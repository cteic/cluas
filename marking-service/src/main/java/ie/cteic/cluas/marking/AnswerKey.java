package ie.cteic.cluas.marking;

import java.util.List;

/** This service's read-only view of a key owned by the keys service. */
public record AnswerKey(Long id, String title, List<Question> questions) {

    public record Question(String label, int marks, List<String> acceptedAnswers) {
    }
}
