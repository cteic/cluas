package ie.cteic.cluas.keys;

import java.net.URI;
import java.util.List;
import javax.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** The controller in this service's MVC. The view is the JSON response, rendered by the web app. */
@RestController
@RequestMapping("/keys")
public class AnswerKeyController {

    private final AnswerKeyRepository repository;

    public AnswerKeyController(AnswerKeyRepository repository) {
        this.repository = repository;
    }

    @GetMapping
    public List<AnswerKey> list() {
        return repository.findAll();
    }

    @GetMapping("/{id}")
    public ResponseEntity<AnswerKey> get(@PathVariable Long id) {
        return repository.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    public ResponseEntity<AnswerKey> create(@Valid @RequestBody AnswerKeyRequest request) {
        AnswerKey saved = repository.save(request.toEntity());
        return ResponseEntity.created(URI.create("/keys/" + saved.getId())).body(saved);
    }
}
