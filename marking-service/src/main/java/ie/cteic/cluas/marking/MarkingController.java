package ie.cteic.cluas.marking;

import java.util.Map;
import javax.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Marks a batch of answers. Nothing is stored: student answers live only in the request. */
@RestController
@RequestMapping("/markings")
public class MarkingController {

    private final KeysClient keysClient;
    private final MarkingService markingService;

    public MarkingController(KeysClient keysClient, MarkingService markingService) {
        this.keysClient = keysClient;
        this.markingService = markingService;
    }

    @PostMapping
    public ResponseEntity<?> mark(@Valid @RequestBody MarkingRequest request) {
        return keysClient.find(request.keyId())
                .<ResponseEntity<?>>map(key -> ResponseEntity.ok(markingService.mark(key, request.students())))
                .orElseGet(() -> ResponseEntity.status(HttpStatus.UNPROCESSABLE_ENTITY)
                        .body(Map.of("error", "Unknown answer key: " + request.keyId())));
    }
}
