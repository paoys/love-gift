import "./studio.css";
import "./studio-auth.css";
import "./studio-panels.css";
import "./studio-story.css";
import "./studio-publish.css";

export default function Layout({ children }: { children: React.ReactNode }) {
  return <div className="studio">{children}</div>;
}
