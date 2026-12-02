import { configureStore, createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { createKey, fetchKeys, markAnswers, type StudentAnswers } from './api';
import type { Decision, Decisions } from './marking/decisions';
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
};

export const loadKeys = createAsyncThunk('cluas/loadKeys', fetchKeys);

export const saveKey = createAsyncThunk('cluas/saveKey', (args: { title: string; questions: Question[] }) =>
  createKey(args.title, args.questions),
);

export const submitForMarking = createAsyncThunk(
  'cluas/submit',
  (args: { keyId: number; rows: StudentAnswers[] }) =>
    markAnswers(
      args.keyId,
      args.rows.filter((row) => row.answers.some((answer) => answer.trim() !== '')),
    ),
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
      state.rows = Array.from({ length: action.payload.students }, (_, i) => emptyRow(i, key.questions.length));
      state.marking = null;
      state.decisions = {};
      state.step = 1;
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
    decisionMade(state, action: PayloadAction<{ key: string; decision: Decision }>) {
      state.decisions[action.payload.key] = action.payload.decision;
    },
    stepChanged(state, action: PayloadAction<number>) {
      state.step = action.payload;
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
        state.keys = action.payload;
        state.selectedKeyId ??= action.payload[0]?.id ?? null;
      })
      .addCase(loadKeys.rejected, (state, action) => {
        state.keysStatus = 'failed';
        state.error = action.error.message ?? 'Could not load answer keys';
      })
      .addCase(saveKey.fulfilled, (state, action) => {
        state.keys.push(action.payload);
        state.selectedKeyId = action.payload.id;
        state.error = null;
      })
      .addCase(saveKey.rejected, (state, action) => {
        state.error = action.error.message ?? 'Could not save the answer key';
      })
      .addCase(submitForMarking.pending, (state) => {
        state.markingStatus = 'loading';
        state.error = null;
      })
      .addCase(submitForMarking.fulfilled, (state, action) => {
        state.markingStatus = 'idle';
        state.marking = action.payload;
        state.decisions = {};
        state.step = 2;
      })
      .addCase(submitForMarking.rejected, (state, action) => {
        state.markingStatus = 'failed';
        state.error = action.error.message ?? 'Marking failed';
      });
  },
});

export const { keySelected, startEntering, answerChanged, labelChanged, rowAdded, decisionMade, stepChanged } =
  cluasSlice.actions;
export const cluasReducer = cluasSlice.reducer;

export function makeStore() {
  return configureStore({ reducer: { cluas: cluasReducer } });
}

export type AppStore = ReturnType<typeof makeStore>;
export type RootState = ReturnType<AppStore['getState']>;
export type AppDispatch = AppStore['dispatch'];
