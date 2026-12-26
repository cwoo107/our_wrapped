import { KineticText, Label, SceneFrame, useBeats } from '../kit';

/** Stand-in for a scene nobody has built yet. */
export function Placeholder({ id, active }: { id: string; active: boolean }) {
  const beat = useBeats(active, [0]);
  return (
    <SceneFrame>
      <Label>Scene to come</Label>
      <KineticText as="h2" className="t-display" text={`*${id}*`} play={beat >= 1} style={{ marginTop: '0.2em' }} />
    </SceneFrame>
  );
}
