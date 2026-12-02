package ie.cteic.cluas.keys;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest
@AutoConfigureMockMvc
class AnswerKeyControllerTest {

    @Autowired
    private MockMvc mvc;

    @Test
    void seedsASampleKeyWithItsTotalMarks() throws Exception {
        mvc.perform(get("/keys"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].totalMarks").value(10));
    }

    @Test
    void createsAKeyAndReadsItBack() throws Exception {
        String body = """
                {"title":"Test 2","questions":[{"label":"Q1","marks":2,"acceptedAnswers":["madra"]}]}
                """;
        String location = mvc.perform(post("/keys").contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getHeader("Location");

        mvc.perform(get(location))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.questions[0].acceptedAnswers[0]").value("madra"));
    }

    @Test
    void rejectsAQuestionWithNoAcceptedAnswers() throws Exception {
        String body = """
                {"title":"Bad","questions":[{"label":"Q1","marks":2,"acceptedAnswers":[]}]}
                """;
        mvc.perform(post("/keys").contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isBadRequest());
    }

    @Test
    void returnsNotFoundForAnUnknownKey() throws Exception {
        mvc.perform(get("/keys/999")).andExpect(status().isNotFound());
    }
}
