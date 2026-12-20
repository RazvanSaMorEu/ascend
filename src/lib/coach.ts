import { gearOf } from './gear';
import { tr } from './i18n';
import { MUSCLE_LABEL, type Exercise } from './types';

export type Coaching = {
  feel: string;
  setup: string[];
  cues: string[];
  mistakes: string[];
  tempo: string;
};

const GEAR_NOTES: Record<string, string> = {
  cable: 'Check the attachment and pulley height. Test the cable path with a light setting.',
  machine: 'Adjust the supports to fit your position. Try the movement with a light setting first.',
  dumbbell: 'Keep room around the weights for the full movement.',
  barbell: 'Check that the load is even and the plates are secured.',
  kettlebell: 'Check your grip and clear the space around the bell.',
  band: 'Check the band for tears and make sure any anchor is secure.',
};

// Movements with photos but no written steps in the source.
const MANUAL: Record<string, string[]> = {
  Iron_Cross: ['Stand with light dumbbells at your sides.', 'Raise your arms out to the sides as you stand tall. Bring the weights forward as you squat, then return to standing with arms out.'],
  'One-Arm_Kettlebell_Swings': ['Start with the bell just ahead of you. Hinge at the hips and grip with one hand.', 'Guide the bell back between your thighs. Stand powerfully through the hips and let the bell float. Hinge again as it returns.'],
  Push_Press: ['Rack the bar at your shoulders and brace your trunk.', 'Dip slightly with an upright torso. Drive through your legs, then press overhead. Lower to the shoulders under control.'],
  Side_Bridge: ['Lie on your side with the supporting elbow beneath the shoulder.', 'Lift the hips into a straight line. Keep breathing and lower before your hips sag. Repeat on the other side.'],
  Side_Jackknife: ['Lie on one side with legs together and the lower arm supporting you.', 'Bring your upper ribs and legs toward one another without pulling on your neck. Lower slowly and switch sides.'],
};

/** Extra cues for the most-used lifts, on top of their family. */
const EXTRA: Record<string, Partial<Pick<Coaching, 'cues' | 'setup' | 'mistakes'>>> = {
  Machine_Triceps_Extension: { cues: ['Keep your upper arms against the pads as you straighten the elbows.'], mistakes: ['Lifting the elbows off the pad or pushing with your torso.'] },
  Cable_Chest_Press: { cues: ['Keep your wrists in line with your forearms. Bring both handles forward without twisting your trunk.'] },
  Cable_Deadlifts: { cues: ['Let the hips move back, then stand tall without leaning back at the finish.'] },
  Machine_Bench_Press: { cues: ['Keep both shoulders supported as you press the handles away.'] },
  Machine_Preacher_Curls: { cues: ['Keep your upper arms in contact with the pad. Control the last part of the return.'] },
  'One-Legged_Cable_Kickback': { cues: ['Keep your pelvis facing forward. End the rep before your lower back starts to arch.'] },
  Cable_Seated_Lateral_Raise: { cues: ['Guide the motion with your elbows. Keep your shoulders away from your ears.'] },
  Barbell_Squat: { setup: ['Bar on your upper traps, not your neck; squeeze it into your back.'], cues: ['Spread the floor with your feet to keep your knees out.'] },
  Barbell_Deadlift: { setup: ['Bar over mid-foot, about 3 cm from your shins. Hips higher than knees, shoulders over the bar.'], cues: ['Pull the slack out of the bar before it leaves the floor.', 'Push the floor away with your legs, then drive your hips in.'] },
  Romanian_Deadlift: { cues: ['Start from standing, not the floor. Stop when your hips can\'t move back further, usually around mid-shin.'] },
  'Barbell_Bench_Press_-_Medium_Grip': { setup: ['Eyes under the bar when you lie down.'], cues: ['Touch just below your nipples, press back up over your shoulders.'] },
  Incline_Dumbbell_Press: { setup: ['Bench at 30–45°. Lower angles hit more chest, higher angles more shoulders.'] },
  Standing_Military_Press: { cues: ['Once the bar passes your forehead, push your head "through the window" under it.'] },
  'Wide-Grip_Lat_Pulldown': { cues: ['Pull the bar to your upper chest, never behind your neck.'] },
  Pullups: { cues: ['Keep your legs quiet and avoid swinging to finish a rep.'] },
  'Chin-Up': { cues: ['Palms toward you, shoulder-width. This works the biceps hard as well.'] },
  Seated_Cable_Rows: { cues: ['Your torso stays almost upright: lean forward a little for the stretch, then sit tall to pull.'] },
  Bent_Over_Barbell_Row: { setup: ['Hinge to about 45° or lower and hold that angle for the whole set.'] },
  'One-Arm_Dumbbell_Row': { cues: ['Pull the dumbbell toward your hip in an arc, not straight up to your armpit.'] },
  Side_Lateral_Raise: { cues: ['Keep the dumbbells level. Don\'t tip them pinky-up like pouring a jug; that turns the shoulder in and can pinch it.'] },
  Face_Pull: { setup: ['Rope at upper-chest to forehead height.'] },
  Barbell_Hip_Thrust: { setup: ['Bench edge just under your shoulder blades, bar padded over your hip crease.'] },
  Leg_Press: { cues: ['Never let your lower back peel off the pad, even if that means less depth.'] },
  Hack_Squat: { cues: ['Keep your heels planted and back supported as you descend.'] },
  Leg_Extensions: { setup: ['Seat back adjusted so your knees are right at the edge of the seat.'] },
  Lying_Leg_Curls: { cues: ['Press your hips into the pad; if they lift, the weight is too heavy.'] },
  Seated_Leg_Curl: { setup: ['Lean your torso forward a little for a bigger hamstring stretch.'] },
  'Triceps_Pushdown_-_Rope_Attachment': { cues: ['Split the rope at the bottom so your hands end beside your thighs.'] },
  Cable_Rope_Overhead_Triceps_Extension: { setup: ['Face away from the stack in a staggered stance, elbows by your ears.'] },
  'EZ-Bar_Skullcrusher': { cues: ['Keep the upper arms steady and use a controlled range.'] },
  Incline_Dumbbell_Curl: { setup: ['Bench at about 45–60°, arms hanging straight down behind your body.'] },
  Barbell_Curl: { cues: ['Keep your elbows from drifting forward at the top; stop when your forearms are vertical.'] },
  Butterfly: { setup: ['Seat height so the handles line up with your mid-chest.'] },
  Cable_Crossover: { cues: ['Step forward so the cables pull your arms back into a stretch, then cross your hands slightly at the end.'] },
  Standing_Calf_Raises: { cues: ['Straight knees target the gastrocnemius; for the deeper soleus use the seated version.'] },
  Seated_Calf_Raise: { cues: ['Bent knees train the soleus. Go slow and deep.'] },
  Cable_Crunch: { setup: ['Kneel, rope at your forehead, hips still.'], cues: ['Crunch your elbows toward your knees by rounding your back; your hips don\'t move.'] },
  Hanging_Leg_Raise: { cues: ['Bend your knees to start if straight legs make you swing.'] },
  Pull_Through: { setup: ['Face away from a low pulley, rope between your legs.'] },
};

// Use the movement's own instructions. Names alone cannot distinguish
// variants such as overhead and seated machine triceps extensions.
export function coachingFor(e: Exercise): Coaching {
  const [first, ...steps] = e.steps.length ? e.steps : MANUAL[e.id] ?? [];
  const extra = EXTRA[e.id];
  const cardio = e.category === 'cardio' || e.load === 'cardio';
  const stretch = e.category === 'stretching';
  const explosive = ['plyometrics', 'olympic weightlifting'].includes(e.category) || /swing|push press/i.test(e.name);
  const gear = gearOf(e);
  const note = !cardio && !stretch && gear && GEAR_NOTES[gear];
  const focus = MUSCLE_LABEL[e.muscle];
  return {
    feel: cardio ? tr('Keep a steady breathing rhythm.') : stretch ? tr('Aim for gentle tension in a comfortable range.') : tr('Primary focus · ') + focus,
    setup: [first || tr('Choose a stable starting position.'), ...(extra?.setup ?? []), ...(note ? [tr(note)] : [])],
    cues: [...(extra?.cues ?? []), ...(steps.length ? steps : [tr('Keep your movement consistent and check your position as you tire.')])],
    mistakes: extra?.mistakes ?? [tr(stretch ? 'Forcing a stretch beyond a comfortable range.' :
      cardio ? 'Starting too fast to keep a consistent rhythm.' :
      gear === 'cable' ? 'Letting the stack pull you out of position on the return.' :
      gear === 'machine' ? 'Losing contact with the supports or letting the weight crash down.' :
      'Changing your movement path as fatigue builds.')],
    tempo: tr(cardio ? 'Choose a pace you can sustain.' : stretch ? 'Move gradually and keep breathing.' :
      e.load === 'timed' || e.id === 'Side_Bridge' ? 'Hold only while you can maintain your position.' :
      explosive ? 'Practise the sequence before adding speed or load.' : 'Keep the return controlled and avoid bouncing into the next rep.'),
  };
}
