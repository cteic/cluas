package ie.cteic.cluas.keys;

import java.util.List;
import javax.validation.Valid;
import javax.validation.constraints.Min;
import javax.validation.constraints.NotBlank;
import javax.validation.constraints.NotEmpty;

public record AnswerKeyRequest(
        @NotBlank String title,
        @NotEmpty List<@Valid QuestionRequest> questions) {

    public record QuestionRequest(
            @NotBlank String label,
            @Min(1) int marks,
            @NotEmpty List<@NotBlank String> acceptedAnswers) {
    }

    public AnswerKey toEntity() {
        return new AnswerKey(title, questions.stream()
                .map(q -> new Question(q.label(), q.marks(), q.acceptedAnswers()))
                .toList());
    }
}
