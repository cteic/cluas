import {
  configureStore,
  createAsyncThunk,
  createSlice,
  type PayloadAction,
} from '@reduxjs/toolkit';

import { createKey, fetchKeys, markAnswers, type StudentAnswers } from './api';
import { applyDecisions, type Decision, type Decisions } from './marking/decisions';
import { pasteIntoRows } from './marking/table-import';
import type { AnswerKey, MarkingResponse, Question } from './marking/types';

export const STEPS = ['Answer key', 'Enter answers', 'Results'] as const;

type RequestStatus = 'idle' | 'loading' | 'failed';

export interface CluasState {
  step: number;
  keys: AnswerKey[];
  keysStatus: RequestStatus;
  selectedKeyId: number | null;
  rows: StudentAnswers[];
  marking: MarkingResponse | null;
  markingStatus: RequestStatus;
  decisions: Decisions;
  error: string | null;
  /** True once the teacher has moved between steps, so a newly shown step takes focus. */
  navigated: boolean;
  /** True while a sleeping service is starting up. */
  waking: boolean;
  /** Read out by screen readers through a polite live region. */
  announcement: string;
}

export const initialState: CluasState = {
  step: 0,
  keys: [],
  keysStatus: 'idle',
  selectedKeyId: null,
  rows: [],
  marking: null,
  markingStatus: 'idle',
  decisions: {},
  error: null,
  navigated: false,
  waking: false,
  announcement: '',
};

export const loadKeys = createAsyncThunk<AnswerKey[]>('cluas/loadKeys', (_arg, { dispatch }) =>
  fetchKeys({ onRetry: () => dispatch(serviceWaking()) })
);

export const saveKey = createAsyncThunk(
  'cluas/saveKey',
  (args: { title: string; questions: Question[] }, { dispatch }) =>
    createKey(args.title, args.questions, { onRetry: () => dispatch(serviceWaking()) })
);

export const submitForMarking = createAsyncThunk(
  'cluas/submit',
  (args: { keyId: number; rows: StudentAnswers[] }, { dispatch }) =>
    markAnswers(
      args.keyId,
      args.rows.filter((row) => row.answers.some((answer) => answer.trim() !== '')),
      { onRetry: () => dispatch(serviceWaking()) }
    )
);

function emptyRow(index: number, questionCount: number): StudentAnswers {
  return { label: `S${index + 1}`, answers: Array.from({ length: questionCount }, () => '') };
}

export function selectedKey(state: CluasState): AnswerKey | undefined {
  return state.keys.find((key) => key.id === state.selectedKeyId);
}

const cluasSlice = createSlice({
  name: 'cluas',
  initialState,
  reducers: {
    keySelected(state, action: PayloadAction<number>) {
      state.selectedKeyId = action.payload;
    },
    startEntering(state, action: PayloadAction<{ students: number }>) {
      const key = selectedKey(state);
      if (!key) {
        state.error = 'Choose an answer key first';
        return;
      }
      state.error = null;
      state.rows = Array.from({ length: action.payload.students }, (_, i) =>
        emptyRow(i, key.questions.length)
      );
      state.marking = null;
      state.decisions = {};
      state.step = 1;
      state.navigated = true;
    },
    answerChanged(state, action: PayloadAction<{ row: number; question: number; value: string }>) {
      const row = state.rows[action.payload.row];
      if (row) {
        row.answers[action.payload.question] = action.payload.value;
      }
    },
    labelChanged(state, action: PayloadAction<{ row: number; value: string }>) {
      const row = state.rows[action.payload.row];
      if (row) {
        row.label = action.payload.value;
      }
    },
    rowAdded(state) {
      const key = selectedKey(state);
      if (key) {
        state.rows.push(emptyRow(state.rows.length, key.questions.length));
      }
    },
    decisionMade(
      state,
      action: PayloadAction<{ key: string; decision: Decision; student: string }>
    ) {
      state.decisions[action.payload.key] = action.payload.decision;
      const total = state.marking?.totalMarks ?? 0;
      const student = state.marking
        ? applyDecisions(state.marking, state.decisions).find(
            (item) => item.label === action.payload.student
          )
        : undefined;
      const verb = action.payload.decision === 'accept' ? 'Accepted' : 'Rejected';
      state.announcement = student
        ? `${verb}. ${student.label} now has ${student.score} out of ${total}.`
        : verb;
    },
    gridPasted(
      state,
      action: PayloadAction<{ start: { row: number; column: number }; cells: string[][] }>
    ) {
      const key = selectedKey(state);
      if (key) {
        state.rows = pasteIntoRows(
          state.rows,
          key.questions.length,
          action.payload.start,
          action.payload.cells
        );
        state.announcement = `Pasted ${action.payload.cells.length} rows.`;
      }
    },
    rowsImported(state, action: PayloadAction<{ cells: string[][]; fileName: string }>) {
      const key = selectedKey(state);
      if (key) {
        state.rows = pasteIntoRows(
          [],
          key.questions.length,
          { row: 0, column: 0 },
          action.payload.cells
        );
        state.announcement = `Imported ${state.rows.length} students from ${action.payload.fileName}.`;
      }
    },
    serviceWaking(state) {
      if (!state.waking) {
        state.waking = true;
        state.announcement = 'Starting the marking service. This takes a few seconds.';
      }
    },
    stepChanged(state, action: PayloadAction<number>) {
      state.step = action.payload;
      state.navigated = true;
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(loadKeys.pending, (state) => {
        state.keysStatus = 'loading';
      })
      .addCase(loadKeys.fulfilled, (state, action) => {
        state.keysStatus = 'idle';
        state.waking = false;
        state.keys = action.payload;
        state.selectedKeyId ??= action.payload[0]?.id ?? null;
      })
      .addCase(loadKeys.rejected, (state, action) => {
        state.keysStatus = 'failed';
        state.waking = false;
        state.error = action.error.message ?? 'Could not load answer keys';
      })
      .addCase(saveKey.fulfilled, (state, action) => {
        state.keys.push(action.payload);
        state.selectedKeyId = action.payload.id;
        state.error = null;
        state.waking = false;
        state.announcement = `Saved ${action.payload.title}. It is now the selected answer key.`;
      })
      .addCase(saveKey.rejected, (state, action) => {
        state.waking = false;
        state.error = action.error.message ?? 'Could not save the answer key';
      })
      .addCase(submitForMarking.pending, (state) => {
        state.markingStatus = 'loading';
        state.error = null;
        state.announcement = 'Marking answers.';
      })
      .addCase(submitForMarking.fulfilled, (state, action) => {
        state.markingStatus = 'idle';
        state.waking = false;
        state.announcement = `Marked ${action.payload.students.length} students.`;
        state.marking = action.payload;
        state.decisions = {};
        state.step = 2;
        state.navigated = true;
      })
      .addCase(submitForMarking.rejected, (state, action) => {
        state.markingStatus = 'failed';
        state.waking = false;
        state.error = action.error.message ?? 'Marking failed';
      });
  },
});

export const {
  keySelected,
  startEntering,
  answerChanged,
  labelChanged,
  rowAdded,
  decisionMade,
  gridPasted,
  rowsImported,
  serviceWaking,
  stepChanged,
} = cluasSlice.actions;
export const cluasReducer = cluasSlice.reducer;

export function makeStore() {
  return configureStore({ reducer: { cluas: cluasReducer } });
}

export type AppStore = ReturnType<typeof makeStore>;
export type RootState = ReturnType<AppStore['getState']>;
export type AppDispatch = AppStore['dispatch'];
