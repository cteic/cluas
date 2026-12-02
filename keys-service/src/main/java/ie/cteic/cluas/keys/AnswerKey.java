package ie.cteic.cluas.keys;

import java.util.ArrayList;
import java.util.List;
import javax.persistence.CascadeType;
import javax.persistence.Entity;
import javax.persistence.FetchType;
import javax.persistence.GeneratedValue;
import javax.persistence.Id;
import javax.persistence.JoinColumn;
import javax.persistence.OneToMany;
import javax.persistence.OrderColumn;

/** The model in this service's MVC: a teacher's answer key for one aural paper. */
@Entity
public class AnswerKey {

    @Id
    @GeneratedValue
    private Long id;

    private String title;

    @OneToMany(cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.EAGER)
    @JoinColumn(name = "answer_key_id")
    @OrderColumn
    private List<Question> questions = new ArrayList<>();

    protected AnswerKey() {
    }

    public AnswerKey(String title, List<Question> questions) {
        this.title = title;
        this.questions = new ArrayList<>(questions);
    }

    public Long getId() { return id; }
    public String getTitle() { return title; }
    public List<Question> getQuestions() { return List.copyOf(questions); }

    public int getTotalMarks() {
        return questions.stream().mapToInt(Question::getMarks).sum();
    }
}
