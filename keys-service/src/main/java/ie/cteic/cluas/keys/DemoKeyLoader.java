package ie.cteic.cluas.keys;

import java.util.List;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

/** Seeds one sample key so the app is usable on first run. The questions are invented, not taken from an exam paper. */
@Component
public class DemoKeyLoader implements CommandLineRunner {

    private final AnswerKeyRepository repository;

    public DemoKeyLoader(AnswerKeyRepository repository) {
        this.repository = repository;
    }

    @Override
    public void run(String... args) {
        if (repository.count() > 0) {
            return;
        }
        repository.save(new AnswerKey("Sample: Cluastuiscint practice test", List.of(
                new Question("1. Cén áit a bhfuil Seán ag obair?", 2, List.of("san ospidéal", "ospidéal")),
                new Question("2. Cén lá a bheidh an cluiche ar siúl?", 2, List.of("Dé Sathairn", "Satharn")),
                new Question("3. Cad a cheannaigh Máire?", 3, List.of("rothar nua", "rothar")),
                new Question("4. Cén t-am a fhágfaidh an bus?", 3, List.of("a hocht a chlog", "8 a chlog", "8.00")))));
    }
}
