package ie.cteic.cluas.keys;

import java.util.ArrayList;
import java.util.List;
import javax.persistence.ElementCollection;
import javax.persistence.Entity;
import javax.persistence.FetchType;
import javax.persistence.GeneratedValue;
import javax.persistence.Id;
import javax.persistence.OrderColumn;

/** One question on an aural paper: the answers a teacher accepts and the marks it is worth. */
@Entity
public class Question {

    @Id
    @GeneratedValue
    private Long id;

    private String label;
    private int marks;

    @ElementCollection(fetch = FetchType.EAGER)
    @OrderColumn
    private List<String> acceptedAnswers = new ArrayList<>();

    protected Question() {
    }

    public Question(String label, int marks, List<String> acceptedAnswers) {
        this.label = label;
        this.marks = marks;
        this.acceptedAnswers = new ArrayList<>(acceptedAnswers);
    }

    public String getLabel() { return label; }
    public int getMarks() { return marks; }
    public List<String> getAcceptedAnswers() { return List.copyOf(acceptedAnswers); }
}
