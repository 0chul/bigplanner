import type { Workflow } from '../data/fireSafetyWorkflow';
import { FIRE_SAFETY_INCIDENT as incident } from '../data/fireSafetyStory';
import './fire-safety-record-art.css';

export default function FireSafetyRecordArt({ story }: { story: Workflow }) {
  return (
    <div className="fa-story-art fa-story-record-art" role="img"
      aria-label={story.logAlt}>
      <div className="fa-record-stack" aria-hidden="true">
        <span className="fa-record-tab">{incident.id}</span>
        <div className="fa-record-cover">
          <span className="fa-record-spine" />
          <div className="fa-record-inscription">
            <strong>{story.log}</strong>
            <span>{story.logIssue}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
