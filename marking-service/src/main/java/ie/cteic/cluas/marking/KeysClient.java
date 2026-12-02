package ie.cteic.cluas.marking;

import java.util.Optional;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestTemplate;

/** Fetches answer keys from the keys service. */
@Component
public class KeysClient {

    private final RestTemplate restTemplate;
    private final String baseUrl;

    public KeysClient(RestTemplate restTemplate, @Value("${keys.base-url}") String baseUrl) {
        this.restTemplate = restTemplate;
        this.baseUrl = baseUrl;
    }

    public Optional<AnswerKey> find(long keyId) {
        try {
            return Optional.ofNullable(restTemplate.getForObject(baseUrl + "/keys/{id}", AnswerKey.class, keyId));
        } catch (HttpClientErrorException.NotFound e) {
            return Optional.empty();
        }
    }
}
