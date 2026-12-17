import { ChevronRight, ClipboardList, HardHat, UserRoundCheck } from 'lucide-react';
import type { Workflow } from '../data/fireSafetyWorkflow';
import { FIRE_SAFETY_INCIDENT as incident } from '../data/fireSafetyStory';
import './fire-safety-handoff-art.css';

export default function FireSafetyHandoffArt({ story }: { story: Workflow }) {
  return (
    <div
      className="fa-story-art fa-story-handoff-art"
      role="img"
      aria-label={story.handoffAlt}
    >
      <div className="fa-handoff-route" aria-hidden="true">
        <div className="fa-handoff-person">
          <span className="fa-handoff-avatar"><UserRoundCheck /></span>
          <strong>{story.manager}</strong>
          <span>{story.product.assign}</span>
        </div>
        <span className="fa-handoff-link" />
        <div className="fa-handoff-ticket">
          <div className="fa-handoff-id"><ClipboardList /><bdi>{incident.id}</bdi></div>
          <div className="fa-handoff-issue">
            <strong>{story.product.request.topic}</strong>
            <span>{story.room}</span>
          </div>
        </div>
        <span className="fa-handoff-link"><ChevronRight /></span>
        <div className="fa-handoff-person fa-handoff-recipient">
          <span className="fa-handoff-avatar"><HardHat /></span>
          <strong>{story.technician}</strong>
          <span>{story.visit}</span>
        </div>
      </div>
    </div>
  );
}
