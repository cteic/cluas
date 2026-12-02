package ie.cteic.cluas.marking;

import java.util.List;
import javax.validation.Valid;
import javax.validation.constraints.NotBlank;
import javax.validation.constraints.NotEmpty;
import javax.validation.constraints.NotNull;

/** Students are identified by a label such as initials or a number, never a full name. */
public record MarkingRequest(
        @NotNull Long keyId,
        @NotEmpty List<@Valid Student> students) {

    public record Student(@NotBlank String label, @NotNull List<String> answers) {
    }
}
