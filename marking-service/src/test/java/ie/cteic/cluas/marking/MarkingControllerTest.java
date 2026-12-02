package ie.cteic.cluas.marking;

import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

@WebMvcTest(MarkingController.class)
@Import({MarkingService.class, MarkingEngine.class})
class MarkingControllerTest {

    private static final AnswerKey KEY = new AnswerKey(1L, "Test", List.of(
            new AnswerKey.Question("Q1", 2, List.of("madra")),
            new AnswerKey.Question("Q2", 3, List.of("Dé Sathairn"))));

    @Autowired
    private MockMvc mvc;

    @MockBean
    private KeysClient keysClient;

    @Test
    void marksAClassAndSummarisesEachQuestion() throws Exception {
        when(keysClient.find(anyLong())).thenReturn(Optional.of(KEY));
        String body = """
                {"keyId":1,"students":[
                  {"label":"S1","answers":["madra","Dé Sathairn"]},
                  {"label":"S2","answers":["madra","De Sathairn"]},
                  {"label":"S3","answers":["","Luan"]}
                ]}
                """;

        mvc.perform(post("/markings").contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalMarks").value(5))
                .andExpect(jsonPath("$.students[0].score").value(5))
                .andExpect(jsonPath("$.students[1].score").value(2))
                .andExpect(jsonPath("$.students[1].results[1].verdict").value("NEAR_MISS_FADA"))
                .andExpect(jsonPath("$.questions[0].correct").value(2))
                .andExpect(jsonPath("$.questions[1].nearMisses").value(1));
    }

    @Test
    void rejectsAnUnknownKey() throws Exception {
        when(keysClient.find(anyLong())).thenReturn(Optional.empty());
        mvc.perform(post("/markings").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"keyId\":9,\"students\":[{\"label\":\"S1\",\"answers\":[]}]}"))
                .andExpect(status().isUnprocessableEntity());
    }

    @Test
    void rejectsABatchWithNoStudents() throws Exception {
        mvc.perform(post("/markings").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"keyId\":1,\"students\":[]}"))
                .andExpect(status().isBadRequest());
    }
}
