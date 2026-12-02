import type { AnswerKey } from './marking/types';
import {
  answerChanged,
  cluasReducer,
  initialState,
  keySelected,
  loadKeys,
  rowAdded,
  startEntering,
} from './store';

const key: AnswerKey = {
  id: 7,
  title: 'Test',
  totalMarks: 4,
  questions: [
    { label: 'Q1', marks: 2, acceptedAnswers: ['a'] },
    { label: 'Q2', marks: 2, acceptedAnswers: ['b'] },
  ],
};

function withKey() {
  return cluasReducer(initialState, loadKeys.fulfilled([key], 'req'));
}

describe('cluas reducer', () => {
  it('selects the first key once keys load', () => {
    expect(withKey().selectedKeyId).toBe(7);
  });

  it('builds an empty grid sized to the key', () => {
    const state = cluasReducer(withKey(), startEntering({ students: 3 }));
    expect(state.step).toBe(1);
    expect(state.rows).toHaveLength(3);
    expect(state.rows[0]).toEqual({ label: 'S1', answers: ['', ''] });
  });

  it('refuses to start without a key', () => {
    const state = cluasReducer(initialState, startEntering({ students: 3 }));
    expect(state.step).toBe(0);
    expect(state.error).toBe('Choose an answer key first');
  });

  it('records an answer and adds a row', () => {
    let state = cluasReducer(withKey(), startEntering({ students: 1 }));
    state = cluasReducer(state, answerChanged({ row: 0, question: 1, value: 'b' }));
    state = cluasReducer(state, rowAdded());
    expect(state.rows[0]?.answers).toEqual(['', 'b']);
    expect(state.rows[1]?.label).toBe('S2');
  });

  it('ignores a selection change to the same key', () => {
    expect(cluasReducer(withKey(), keySelected(7)).selectedKeyId).toBe(7);
  });
});
