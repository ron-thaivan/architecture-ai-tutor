import { useSearchParams } from "react-router-dom";
import LearningModel from "./LearningModel";
import ArchitectureLearning from "./ArchitectureLearning";
import { useAuth } from "./context/AuthContext";
import "./LearningMode.css";

export default function LearningMode() {
  const [params, setParams] = useSearchParams();
  const architecture = params.get("course") === "architecture";
  const { user, loading } = useAuth();
  return <>
    <div className="learning-course-switch">
      <label htmlFor="learning-course">Chat with a Tutor</label>
      <select id="learning-course" value={architecture ? "architecture" : "textbook"} onChange={event => {
        const next = new URLSearchParams(params);
        next.set("course", event.target.value);
        setParams(next);
      }}>
        <option value="textbook">Architecture chat</option>
        <option value="architecture">Architecture exercises</option>
      </select>
    </div>
    {architecture ? loading ? <p>Loading lessons…</p> : <ArchitectureLearning ownerId={user?.uid || "guest"} /> : <LearningModel />}
  </>;
}
