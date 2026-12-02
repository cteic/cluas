package ie.cteic.cluas.marking;

import java.util.List;
import java.util.Map;

public record MarkingResponse(
        Long keyId,
        int totalMarks,
        List<StudentResult> students,
        List<QuestionSummary> questions) {

    public record StudentResult(String label, int score, List<MarkingEngine.QuestionResult> results) {
    }

    /** How the whole class did on one question, so the teacher sees what to re-teach. */
    public record QuestionSummary(String label, int correct, int nearMisses, Map<Verdict, Long> verdicts) {
    }
}
