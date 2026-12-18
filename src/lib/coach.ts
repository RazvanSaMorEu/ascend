import { gearOf } from './gear';
import type { Exercise } from './types';

/**
 * Coaching for full muscle activation. Every exercise gets it: cues come from its
 * movement family (worked out from the name, muscle and category), plus notes for
 * the gear it uses, plus extra cues for the lifts people do most.
 */
export type Coaching = {
  /** Where you should feel it working. */
  feel: string;
  /** Before the first rep. */
  setup: string[];
  /** During every rep. */
  cues: string[];
  /** What steals tension from the target muscle. */
  mistakes: string[];
  /** Rep speed for the most growth. */
  tempo: string;
};

type Family = {
  key: string;
  match: (n: string, e: Exercise) => boolean;
  c: Coaching;
};

const SLOW_ECC = 'Lower in 2–3 s, no pause at the top, 1 s up.';
const PAUSE_STRETCH = 'Lower in 2–3 s and pause 1 s in the stretch.';
const SQUEEZE = 'Lift in 1 s, hold the squeeze 1 s, lower in 2–3 s.';

const has = (n: string, ...words: string[]) => words.some((w) => n.includes(w));

const FAMILIES: Family[] = [
  // ---------- Non-lifting categories first ----------
  {
    key: 'stretch',
    match: (_n, e) => e.category === 'stretching',
    c: {
      feel: 'A strong but bearable pull in the muscle being stretched, never in the joint.',
      setup: ['Warm up a little first; stretch warm muscles, not cold ones.'],
      cues: ['Ease into it until you feel a pull at about 6 out of 10.', 'Breathe out slowly and let the muscle relax a little further each breath.', 'Hold 30–60 s, 2–3 times.'],
      mistakes: ['Bouncing into the stretch.', 'Pushing into sharp or joint pain.'],
      tempo: 'Static hold: 30–60 s.',
    },
  },
  {
    key: 'cardio',
    match: (_n, e) => e.category === 'cardio',
    c: {
      feel: 'Breathing harder and legs working steadily.',
      setup: ['Set seat or handle height so your knees and back stay comfortable.'],
      cues: ['For easy cardio you should still be able to talk in short sentences.', 'For intervals: hard for 20–60 s, then easy until your breathing settles.'],
      mistakes: ['Leaning on the handles, which takes work off your legs.', 'Going all-out every session; most cardio should be easy.'],
      tempo: 'Steady pace or set intervals.',
    },
  },
  {
    key: 'plyo',
    match: (_n, e) => e.category === 'plyometrics',
    c: {
      feel: 'Fast, springy effort through hips, knees and ankles.',
      setup: ['Do these fresh, before heavy lifting, on a non-slip surface.'],
      cues: ['Move as fast and explosively as you can on every rep.', 'Land softly: hips back, knees over toes, no knees caving in.', 'Stop the set when speed drops; this is power work, not endurance.'],
      mistakes: ['Grinding out slow reps.', 'Stiff-legged landings.'],
      tempo: 'Explosive up, soft controlled landing; full rest between sets.',
    },
  },
  {
    key: 'olympic',
    match: (n, e) => e.category === 'olympic weightlifting' || has(n, 'clean', 'snatch', 'jerk'),
    c: {
      feel: 'Whole-body power from legs and hips, with the bar travelling close to you.',
      setup: ['Bar over mid-foot, shoulders slightly in front of the bar, flat back.', 'Learn these light; technique matters more than load here.'],
      cues: ['Push the floor away first, then jump and shrug hard as the bar passes your thighs.', 'Keep the bar close; it should brush your body.', 'Pull yourself under the bar fast and catch with a solid brace.'],
      mistakes: ['Pulling early with the arms.', 'Letting the bar swing away from you.'],
      tempo: 'Explosive; reset each rep.',
    },
  },
  {
    key: 'strongman',
    match: (_n, e) => e.category === 'strongman',
    c: {
      feel: 'Full-body effort, heavy grip and a hard brace through your trunk.',
      setup: ['Brace your stomach as if about to be punched before every lift or step.'],
      cues: ['Keep your back neutral and the load close to your body.', 'Take short, quick steps when carrying.'],
      mistakes: ['Rounding the lower back under load.', 'Holding your breath for the whole set.'],
      tempo: 'Controlled power; rest fully between efforts.',
    },
  },

  // ---------- Legs ----------
  {
    key: 'calf',
    match: (n, e) => e.muscle === 'calves' || has(n, 'calf'),
    c: {
      feel: 'A deep stretch at the bottom and a hard cramp-like squeeze high on your calves at the top.',
      setup: ['Balls of your feet on the edge, heels free to drop below the step.'],
      cues: ['Drop your heels as low as they go and pause 1–2 s in the stretch.', 'Push up through the big toe to the highest point and hold 1 s.', 'Keep your knees fixed: the ankle does all the work.'],
      mistakes: ['Bouncing out of the bottom (the tendon does the work, not the muscle).', 'Short half reps at the top.'],
      tempo: 'Up 1 s, squeeze 1 s, down 2 s, pause 2 s in the stretch.',
    },
  },
  {
    key: 'leg_ext',
    match: (n) => has(n, 'leg extension'),
    c: {
      feel: 'The front of your thighs burning, especially just above the knee.',
      setup: ['Knee joint lined up with the machine pivot; pad on your lower shin just above the ankle.', 'Lean your back slightly back or grip the handles to stay in the seat.'],
      cues: ['Straighten your legs fully and squeeze your quads hard for 1 s.', 'Lower slowly until your knees are bent past 90°.', 'Toes pointing up, not out.'],
      mistakes: ['Kicking the weight up and letting it drop.', 'Lifting your hips off the seat.'],
      tempo: SQUEEZE,
    },
  },
  {
    key: 'leg_curl',
    match: (n) => has(n, 'leg curl', 'hamstring curl', 'glute ham', 'glute-ham', 'nordic'),
    c: {
      feel: 'The back of your thighs, from behind the knee up to the glutes.',
      setup: ['Knee joint lined up with the machine pivot; pad just above your heels.', 'Hips pressed into the pad. Seated versions stretch the hamstrings more, so prefer them if you have the choice.'],
      cues: ['Curl your heels toward your glutes and squeeze 1 s.', 'Lower slowly to almost straight legs.', 'Point your toes up (pulled toward the shins) for more hamstring.'],
      mistakes: ['Hips lifting off the pad.', 'Stopping short of full extension.'],
      tempo: SQUEEZE,
    },
  },
  {
    key: 'adductor',
    match: (n, e) => has(n, 'adduct') || (e.muscle === 'quads' && has(n, 'adductor')),
    c: {
      feel: 'Inner thighs.',
      setup: ['Set the start width to a stretch you can control.'],
      cues: ['Squeeze your knees together and hold 1 s.', 'Open slowly to a deep stretch.'],
      mistakes: ['Letting the stack slam at the open position.'],
      tempo: PAUSE_STRETCH,
    },
  },
  {
    key: 'abductor',
    match: (n) => has(n, 'abduct', 'clam', 'side-lying leg', 'fire hydrant'),
    c: {
      feel: 'The upper outer side of your glutes.',
      setup: ['Sit tall or lean slightly forward. Leaning forward hits the upper glutes more.'],
      cues: ['Push your knees out and hold the widest point 1 s.', 'Return slowly without letting the weight rest.'],
      mistakes: ['Swinging with momentum.', 'Rocking your torso to move the weight.'],
      tempo: SQUEEZE,
    },
  },
  {
    key: 'hip_thrust',
    match: (n) => has(n, 'hip thrust', 'glute bridge', 'hip raise', 'hip lift', 'butt lift', 'glute kickback', 'cable kickback', 'donkey kick', 'pull through', 'pull-through', 'frog pump'),
    c: {
      feel: 'Your glutes, hardest at full hip extension. Not your lower back or hamstrings.',
      setup: ['Feet planted so your shins are vertical at the top.', 'Chin tucked, eyes forward. This keeps your ribs down and the work in your glutes.'],
      cues: ['Drive through your heels and squeeze your glutes to lock out the hips.', 'Tilt your pelvis under (tuck) at the top, as if pulling your belt buckle up.', 'Hold the top 1 s, lower under control.'],
      mistakes: ['Arching your lower back to finish the rep.', 'Feet too far out (hamstrings take over) or too close (quads take over).'],
      tempo: SQUEEZE,
    },
  },
  {
    key: 'hinge',
    match: (n, e) =>
      has(n, 'deadlift', 'good morning', 'rdl', 'swing', 'hyperextension', 'back extension', 'rack pull', 'stiff-leg', 'stiff leg') && !has(n, 'cable deadlift'),
    c: {
      feel: 'Hamstrings stretching on the way down, glutes driving you up. Your lower back stays tight but should not burn.',
      setup: ['Feet hip-width, load close to your legs.', 'Brace: big breath into your belly, then tighten like bracing for a punch.'],
      cues: ['Push your hips back like closing a car door with your butt. The knees bend only slightly.', 'Keep the weight close to your legs the whole way.', 'Go down until you feel a strong hamstring stretch with a flat back, then drive your hips forward.', 'Stand tall at the top and squeeze your glutes; don\'t lean back.'],
      mistakes: ['Rounding your lower back to reach lower.', 'Squatting the weight down instead of pushing the hips back.', 'Leaning back at lockout.'],
      tempo: PAUSE_STRETCH,
    },
  },
  {
    key: 'lunge',
    match: (n) => has(n, 'lunge', 'split squat', 'step-up', 'step up', 'bulgarian', 'pistol', 'single-leg squat', 'single leg squat'),
    c: {
      feel: 'Front-leg quads and glutes. Lean your torso forward slightly for more glutes, stay upright for more quads.',
      setup: ['Take a long enough stance that the front heel stays down at the bottom.'],
      cues: ['Drop your back knee straight down until it almost touches the floor.', 'Push through the front heel and mid-foot to stand.', 'Keep the front knee tracking over your toes, not caving in.'],
      mistakes: ['Pushing off the back leg.', 'Front heel lifting.'],
      tempo: PAUSE_STRETCH,
    },
  },
  {
    key: 'leg_press',
    match: (n) => has(n, 'leg press', 'hack squat', 'machine squat', 'pendulum', 'v-squat', 'belt squat'),
    c: {
      feel: 'Quads, plus glutes at the bottom. Feet lower on the platform means more quads, higher means more glutes.',
      setup: ['Back and hips flat against the pad the whole set.', 'Feet shoulder-width, toes slightly out.'],
      cues: ['Lower as deep as you can while your lower back stays on the pad.', 'Drive through your whole foot without locking your knees hard at the top.', 'Keep your knees in line with your toes.'],
      mistakes: ['Hips rolling off the pad at the bottom (rounds your lower back).', 'Quarter reps with too much weight.', 'Slamming your knees into lockout.'],
      tempo: PAUSE_STRETCH,
    },
  },
  {
    key: 'squat',
    match: (n, e) => has(n, 'squat', 'cable deadlift') || (e.muscle === 'quads' && e.mechanic === 'compound'),
    c: {
      feel: 'Quads and glutes working together, with a solid brace in your trunk.',
      setup: ['Feet about shoulder-width, toes turned out 15–30°.', 'Big breath into your belly, brace hard, then unrack or start.'],
      cues: ['Sit down between your heels, knees travelling out over your toes.', 'Go at least to thighs parallel if your back stays neutral; deeper builds more muscle.', 'Drive up through your whole foot, chest and hips rising together.'],
      mistakes: ['Knees caving inward.', 'Heels lifting.', 'Hips shooting up first so it turns into a good morning.'],
      tempo: PAUSE_STRETCH,
    },
  },

  // ---------- Chest ----------
  {
    key: 'fly',
    match: (n, e) => (e.muscle === 'chest' || e.muscle === 'shoulders') && has(n, 'fly', 'flye', 'crossover', 'butterfly', 'pec deck', 'iron cross', 'svend') && !has(n, 'reverse', 'rear'),
    c: {
      feel: 'A wide stretch across your chest, then a hard squeeze in the middle of your chest.',
      setup: ['Slight fixed bend in the elbows, as if hugging a tree.', 'Shoulder blades pulled back and down, chest proud.'],
      cues: ['Open wide until you feel a deep chest stretch, not shoulder strain.', 'Bring your hands together by squeezing your chest, as if pushing your biceps together.', 'Keep the elbow angle the same the whole rep.'],
      mistakes: ['Bending the elbows more to turn it into a press.', 'Shoulders rolling forward at the squeeze.'],
      tempo: PAUSE_STRETCH,
    },
  },
  {
    key: 'dip',
    match: (n) => has(n, 'dip'),
    c: {
      feel: 'Lean forward and flare your elbows a little for chest; stay upright with elbows tucked for triceps.',
      setup: ['Shoulders pulled down away from your ears before the first rep.'],
      cues: ['Lower until your upper arms are about parallel to the floor, or to a comfortable stretch.', 'Push up to straight arms without shrugging.'],
      mistakes: ['Dropping too deep with shoulders rolled forward.', 'Shrugging the shoulders up.'],
      tempo: SLOW_ECC,
    },
  },
  {
    key: 'chest_press',
    match: (n, e) =>
      (e.muscle === 'chest' && has(n, 'press', 'push-up', 'pushup', 'push up')) ||
      has(n, 'bench press', 'chest press', 'floor press') ||
      (has(n, 'push-up', 'pushup', 'push up') && !has(n, 'handstand')),
    c: {
      feel: 'Chest doing most of the work, triceps helping at lockout. Not the front of your shoulders.',
      setup: ['Shoulder blades squeezed back and down, as if putting them in your back pockets. Keep them there.', 'Small natural arch, feet planted, butt on the bench.', 'Grip so your forearms are vertical at the bottom.'],
      cues: ['Elbows about 45–60° from your body, not flared out to 90°.', 'Lower under control to your lower chest and get a full stretch.', 'Press up and slightly back, thinking "push my chest away from the weight".'],
      mistakes: ['Shoulders rolling forward at the top, which shifts work to the front delts.', 'Bouncing off the chest.', 'Elbows flared straight out.'],
      tempo: SLOW_ECC,
    },
  },

  // ---------- Shoulders ----------
  {
    key: 'rear_delt',
    match: (n) => has(n, 'rear delt', 'reverse fly', 'reverse flye', 'reverse machine fly', 'face pull', 'pull apart', 'pull-apart', 'rear lateral', 'bent over low-pulley side lateral', 'low-pulley side lateral'),
    c: {
      feel: 'The back of your shoulders, not between your shoulder blades.',
      setup: ['Light weight: rear delts are small and easy to take over with traps.'],
      cues: ['Lead with your elbows and move your arms out wide, in a big arc.', 'Keep your shoulder blades fairly still; don\'t pinch them hard together.', 'For face pulls, pull toward your eyebrows and end with your hands beside your ears, thumbs back.'],
      mistakes: ['Squeezing your shoulder blades so the traps do the work.', 'Using momentum or going too heavy.'],
      tempo: SQUEEZE,
    },
  },
  {
    key: 'lateral',
    match: (n) => has(n, 'lateral raise', 'side lateral', 'side raise', 'deltoid raise', 'lateral-raise', 'y-raise', 'y raise') || (has(n, 'lateral') && has(n, 'raise')),
    c: {
      feel: 'The side of your shoulders, burning. Not your traps or neck.',
      setup: ['Lean your torso slightly forward and keep a soft bend in the elbows.'],
      cues: ['Raise your arms out to the sides, leading with your elbows, until they\'re level with your shoulders.', 'Think "push the weight out to the walls", not up.', 'Lower slowly; keep tension at the bottom instead of resting.'],
      mistakes: ['Shrugging your shoulders up toward your ears.', 'Swinging with your hips.', 'Going far above shoulder height, which shifts work to the traps.'],
      tempo: SLOW_ECC,
    },
  },
  {
    key: 'front_raise',
    match: (n) => has(n, 'front raise', 'front plate raise', 'front cable raise', 'front dumbbell raise', 'front two-dumbbell'),
    c: {
      feel: 'The front of your shoulders.',
      setup: ['Stand tall with your stomach braced.'],
      cues: ['Raise to about eye level with nearly straight arms.', 'Lower slowly.'],
      mistakes: ['Leaning back to swing the weight up.'],
      tempo: SLOW_ECC,
    },
  },
  {
    key: 'upright_row',
    match: (n) => has(n, 'upright row', 'upright cable row', 'high pull'),
    c: {
      feel: 'Side shoulders and upper traps.',
      setup: ['Grip at least shoulder-width. A wider grip is easier on the shoulders.'],
      cues: ['Lead with your elbows and pull until they reach shoulder height; no higher.', 'Keep the bar or handles close to your body.'],
      mistakes: ['Narrow grip with elbows above the shoulders, which can pinch the shoulder joint.'],
      tempo: SLOW_ECC,
    },
  },
  {
    key: 'shrug',
    match: (n) => has(n, 'shrug'),
    c: {
      feel: 'Upper traps, at the top of your shoulders and up into your neck.',
      setup: ['Arms straight and relaxed; your hands are just hooks.'],
      cues: ['Shrug straight up toward your ears and hold 1–2 s.', 'Lower to a full stretch.'],
      mistakes: ['Rolling your shoulders in circles.', 'Bending your elbows to help.'],
      tempo: 'Up 1 s, hold 2 s, down 2 s.',
    },
  },
  {
    key: 'overhead_press',
    match: (n, e) =>
      has(n, 'shoulder press', 'military', 'overhead press', 'arnold', 'push press', 'handstand', 'seesaw press', 'kettlebell press', 'para press') ||
      (e.muscle === 'shoulders' && has(n, 'press')),
    c: {
      feel: 'The front and side of your shoulders, with your triceps finishing the rep.',
      setup: ['Squeeze your glutes and brace your stomach so your lower back doesn\'t arch.', 'Start with the weight at about chin height, forearms vertical.'],
      cues: ['Press straight up and move your head slightly back so the weight passes your face.', 'Finish with the weight over the middle of your head, arms fully straight.', 'Lower under control back to chin level.'],
      mistakes: ['Leaning far back, which turns it into an incline press.', 'Flaring the elbows straight out to the sides.'],
      tempo: SLOW_ECC,
    },
  },
  {
    key: 'rotator',
    match: (n) => has(n, 'external rotation', 'internal rotation', 'rotator', 'cuban'),
    c: {
      feel: 'Deep inside the shoulder; this is joint-health work.',
      setup: ['Elbow tucked against your side (a rolled towel helps).'],
      cues: ['Rotate slowly through the full range you control.', 'Use light weight and 12–20 smooth reps.'],
      mistakes: ['Elbow drifting away from your body.', 'Going heavy.'],
      tempo: '2 s each way.',
    },
  },

  // ---------- Back ----------
  {
    key: 'pullover',
    match: (n) => has(n, 'pullover', 'straight-arm', 'straight arm', 'rope straight'),
    c: {
      feel: 'Your lats, down the sides of your back toward your hips.',
      setup: ['Nearly straight arms with a soft elbow bend that stays fixed.', 'Hinge slightly forward on cable versions.'],
      cues: ['Reach up into a big lat stretch.', 'Sweep your hands down to your thighs by pulling with your armpits, not your hands.', 'Squeeze 1 s at your hips.'],
      mistakes: ['Bending your elbows to turn it into a pushdown.', 'Rounding forward to finish the rep.'],
      tempo: PAUSE_STRETCH,
    },
  },
  {
    key: 'vertical_pull',
    match: (n) => has(n, 'pulldown', 'pull-down', 'pullup', 'pull-up', 'pull up', 'chin-up', 'chin up',  'chins', 'muscle up', 'muscle-up', 'rope climb', 'high row'),
    c: {
      feel: 'Your lats, wide down the sides of your back. Your arms should feel like hooks.',
      setup: ['Grip just outside shoulder-width. A thumbless grip helps take the biceps out.', 'Thighs locked under the pad on pulldowns.'],
      cues: ['Start each rep by pulling your shoulders down away from your ears.', 'Drive your elbows down to your back pockets, chest up to meet the bar.', 'At the top, let your arms fully straighten for a big lat stretch.'],
      mistakes: ['Leaning far back and rowing the weight.', 'Half reps that never reach the stretch.', 'Pulling with your hands and biceps instead of your elbows.'],
      tempo: PAUSE_STRETCH,
    },
  },
  {
    key: 'row',
    match: (n, e) => has(n, 'row') && !has(n, 'upright', 'rear-delt row', 'rear delt row'),
    c: {
      feel: 'Mid-back and lats. Pull to your lower stomach with elbows close for lats; to your lower chest with elbows wider for the upper back.',
      setup: ['Flat, braced back. Chest supported if you have a pad.', 'Let the weight pull your shoulder blades forward at the start of each rep.'],
      cues: ['Start the rep by pulling your shoulder blades back, then drive your elbows behind you.', 'Squeeze 1 s as if pinching a pencil between your shoulder blades.', 'Return to a full stretch with arms straight.'],
      mistakes: ['Jerking the torso back to swing the weight.', 'Shrugging toward your ears.', 'Cutting the stretch short.'],
      tempo: SQUEEZE,
    },
  },

  // ---------- Arms ----------
  {
    key: 'hammer',
    match: (n, e) => e.muscle === 'biceps' && has(n, 'hammer'),
    c: {
      feel: 'The outer side of your upper arm (brachialis) and the top of your forearm.',
      setup: ['Thumbs up, palms facing each other.'],
      cues: ['Keep your elbows pinned at your sides.', 'Curl up to shoulder height, squeeze, lower to fully straight arms.'],
      mistakes: ['Swinging your body.', 'Elbows drifting forward.'],
      tempo: SLOW_ECC,
    },
  },
  {
    key: 'wrist',
    match: (n, e) => e.muscle === 'forearms' || has(n, 'wrist', 'finger curl', 'plate pinch', 'hand squeeze'),
    c: {
      feel: 'Forearm muscles.',
      setup: ['Forearms resting on your thighs or a bench, wrists just past the edge.'],
      cues: ['Move only at the wrist, through the full range.', 'Higher reps (12–25) work well.'],
      mistakes: ['Lifting with your arms or shoulders.'],
      tempo: SLOW_ECC,
    },
  },
  {
    key: 'curl',
    match: (n, e) => e.muscle === 'biceps' || (has(n, 'curl') && !has(n, 'leg', 'hamstring', 'wrist', 'back curl')),
    c: {
      feel: 'Your biceps, with a hard squeeze at the top.',
      setup: ['Palms up, elbows at your sides or slightly in front.', 'Incline and behind-the-body versions stretch the biceps more; preacher versions load the bottom.'],
      cues: ['Curl by bending only the elbow and turn your pinky up hard at the top.', 'Lower all the way to fully straight arms. The bottom half matters.', 'Keep your elbows still.'],
      mistakes: ['Swinging your body or shoulders to start the rep.', 'Stopping short of straight arms.', 'Wrists curling in to help.'],
      tempo: SLOW_ECC,
    },
  },
  {
    key: 'skull',
    match: (n, e) => e.muscle === 'triceps' && has(n, 'extension', 'skull', 'french', 'overhead', 'jm press', 'tate'),
    c: {
      feel: 'The back of your upper arm. Overhead and lying versions load the big long head in a stretch.',
      setup: ['Upper arms still and pointing the same way the whole set.'],
      cues: ['Lower behind your head until you get a deep triceps stretch.', 'Straighten your arms fully and squeeze 1 s.', 'Only your elbows move.'],
      mistakes: ['Elbows flaring out wide.', 'Upper arms swinging to help.'],
      tempo: PAUSE_STRETCH,
    },
  },
  {
    key: 'pushdown',
    match: (n, e) => e.muscle === 'triceps' || has(n, 'pushdown', 'push-down', 'kickback', 'close-grip bench', 'close grip bench', 'close-grip press'),
    c: {
      feel: 'The back of your upper arm, hardest at full lockout.',
      setup: ['Elbows pinned to your sides, a slight forward lean.'],
      cues: ['Push down until your arms are fully straight and squeeze 1 s.', 'With a rope, spread the ends apart at the bottom.', 'Let your forearms come up past 90° on the way back.'],
      mistakes: ['Elbows drifting forward so your lats and chest help.', 'Leaning your bodyweight over the handle.'],
      tempo: SQUEEZE,
    },
  },

  // ---------- Core ----------
  {
    key: 'plank',
    match: (n) => has(n, 'plank', 'hollow', 'dead bug', 'bird dog', 'l-sit', 'bridge hold', 'side bridge'),
    c: {
      feel: 'Your whole stomach working to keep you still.',
      setup: ['Elbows under your shoulders.'],
      cues: ['Squeeze your glutes and pull your ribs down toward your hips so your lower back doesn\'t sag.', 'Keep breathing slowly behind the brace.'],
      mistakes: ['Hips sagging or piked high.', 'Holding your breath.'],
      tempo: 'Hold 20–60 s with full tension.',
    },
  },
  {
    key: 'anti_rot',
    match: (n) => has(n, 'pallof', 'wood chop', 'woodchop', 'cable lift', 'russian twist', 'twist', 'side bend', 'oblique', 'judo', 'windmill', 'landmine'),
    c: {
      feel: 'The sides of your waist (obliques).',
      setup: ['Feet planted shoulder-width, glutes tight.'],
      cues: ['Move from your trunk; your hips stay still unless the exercise asks them to rotate.', 'Control the return. Resisting the pull back is half the work.'],
      mistakes: ['Swinging with arm momentum.', 'Twisting through your lower back with no brace.'],
      tempo: SLOW_ECC,
    },
  },
  {
    key: 'leg_raise',
    match: (n) => has(n, 'leg raise', 'knee raise', 'knee tuck', 'knee-up', 'hip raise on', 'reverse crunch', 'toes to bar', 'flutter', 'scissor', 'jackknife', 'v-up', 'pull-in'),
    c: {
      feel: 'Your lower stomach, as your pelvis curls up.',
      setup: ['Hanging: shoulders active, not dangling loose.'],
      cues: ['Curl your pelvis up toward your ribs; don\'t just lift your legs.', 'Lower slowly without swinging.'],
      mistakes: ['Swinging and using momentum.', 'Only lifting the legs, which works the hip flexors more than the abs.'],
      tempo: SLOW_ECC,
    },
  },
  {
    key: 'crunch',
    match: (n, e) => e.muscle === 'core' || has(n, 'crunch', 'sit-up', 'situp', 'ab roller', 'rollout', 'ab wheel'),
    c: {
      feel: 'Your six-pack muscles shortening hard. Not your neck or hip flexors.',
      setup: ['Hands lightly by your head, or holding the rope at your forehead on cable crunches.'],
      cues: ['Curl your spine down rib by rib, bringing your ribs toward your hips.', 'Breathe out hard at the bottom of the crunch and squeeze 1 s.', 'Let your stomach stretch fully on the way back.'],
      mistakes: ['Pulling on your neck.', 'Hinging at the hips instead of rounding the spine (that works the hip flexors).'],
      tempo: SQUEEZE,
    },
  },
  {
    key: 'neck',
    match: (n) => has(n, 'neck'),
    c: {
      feel: 'Neck muscles.',
      setup: ['Very light load to start.'],
      cues: ['Slow, small, controlled movement in every direction.'],
      mistakes: ['Jerking the head.'],
      tempo: '2 s each way.',
    },
  },
];

/** Fallbacks by muscle when no family matched. */
const BY_MUSCLE: Record<string, Coaching> = {
  default: {
    feel: 'The target muscle, not your joints.',
    setup: ['Set up so you can control the whole range of motion.'],
    cues: ['Use a full range of motion you can control.', 'Think about squeezing the target muscle, not just moving the weight.', 'Stop 1–2 reps before your form breaks.'],
    mistakes: ['Momentum and half reps.'],
    tempo: SLOW_ECC,
  },
};

const GEAR_NOTES: Record<string, string> = {
  cable: 'Cable: step back so there\'s tension even at the start, and set the pulley so the cable pulls directly against the movement.',
  machine: 'Machine: adjust the seat so the joint that moves (shoulder, knee or elbow) lines up with the machine\'s pivot.',
  dumbbell: 'Dumbbells: you can move each arm freely; use that for a deeper stretch than a barbell allows.',
  barbell: 'Barbell: grip evenly using the rings on the bar as markers, and collar the plates.',
  kettlebell: 'Kettlebell: the weight hangs below your hand; keep your wrist straight.',
  band: 'Band: tension is lowest at the start, so set up with a little stretch already in the band.',
  bodyweight: 'Bodyweight: once you can do 15+ clean reps, slow down or add weight to keep it hard.',
};

/** Extra cues for the most-used lifts, on top of their family. */
const EXTRA: Record<string, Partial<Pick<Coaching, 'cues' | 'setup' | 'mistakes'>>> = {
  Barbell_Squat: { setup: ['Bar on your upper traps, not your neck; squeeze it into your back.'], cues: ['Spread the floor with your feet to keep your knees out.'] },
  Barbell_Deadlift: { setup: ['Bar over mid-foot, about 3 cm from your shins. Hips higher than knees, shoulders over the bar.'], cues: ['Pull the slack out of the bar before it leaves the floor.', 'Push the floor away with your legs, then drive your hips in.'] },
  Romanian_Deadlift: { cues: ['Start from standing, not the floor. Stop when your hips can\'t move back further, usually around mid-shin.'] },
  'Barbell_Bench_Press_-_Medium_Grip': { setup: ['Eyes under the bar when you lie down.'], cues: ['Touch just below your nipples, press back up over your shoulders.'] },
  Incline_Dumbbell_Press: { setup: ['Bench at 30–45°. Lower angles hit more chest, higher angles more shoulders.'] },
  Standing_Military_Press: { cues: ['Once the bar passes your forehead, push your head "through the window" under it.'] },
  'Wide-Grip_Lat_Pulldown': { cues: ['Pull the bar to your upper chest, never behind your neck.'] },
  Pullups: { cues: ['Chest to the bar, not just chin over. Full dead hang at the bottom.'] },
  'Chin-Up': { cues: ['Palms toward you, shoulder-width. This works the biceps hard as well.'] },
  Seated_Cable_Rows: { cues: ['Your torso stays almost upright: lean forward a little for the stretch, then sit tall to pull.'] },
  Bent_Over_Barbell_Row: { setup: ['Hinge to about 45° or lower and hold that angle for the whole set.'] },
  'One-Arm_Dumbbell_Row': { cues: ['Pull the dumbbell toward your hip in an arc, not straight up to your armpit.'] },
  Side_Lateral_Raise: { cues: ['Keep the dumbbells level. Don\'t tip them pinky-up like pouring a jug; that turns the shoulder in and can pinch it.'] },
  Face_Pull: { setup: ['Rope at upper-chest to forehead height.'] },
  Barbell_Hip_Thrust: { setup: ['Bench edge just under your shoulder blades, bar padded over your hip crease.'] },
  Leg_Press: { cues: ['Never let your lower back peel off the pad, even if that means less depth.'] },
  Hack_Squat: { cues: ['Go deep: the bottom of a hack squat is where it builds the most quad.'] },
  Leg_Extensions: { setup: ['Seat back adjusted so your knees are right at the edge of the seat.'] },
  Lying_Leg_Curls: { cues: ['Press your hips into the pad; if they lift, the weight is too heavy.'] },
  Seated_Leg_Curl: { setup: ['Lean your torso forward a little for a bigger hamstring stretch.'] },
  'Triceps_Pushdown_-_Rope_Attachment': { cues: ['Split the rope at the bottom so your hands end beside your thighs.'] },
  Cable_Rope_Overhead_Triceps_Extension: { setup: ['Face away from the stack in a staggered stance, elbows by your ears.'] },
  'EZ-Bar_Skullcrusher': { cues: ['Lower the bar behind your head, not to your forehead, for a bigger stretch and easier elbows.'] },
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

function familyFor(e: Exercise): Family | null {
  if (/ab roller|pull.through|hip raise|to chin/i.test(e.name)) return null;
  const n = e.name.toLowerCase();
  for (const f of FAMILIES) if (f.match(n, e)) return f;
  return null;
}

export function coachingFor(e: Exercise): Coaching {
  const fam = familyFor(e);
  // When the movement varies from a standard lift, prefer its own instructions.
  const specialized = /turkish|get.up|swings?|flutter|jackknife|shrug|high pulley|iron cross|svend|incline pushdown|back fly|kneeling squat|straight.arm front|pullover|high pull|pull.through|hip raise|ab roller|to chin/i.test(e.name);
  if (e.steps.length && (!fam || specialized || ['stretch','cardio','olympic','strongman','plyo'].includes(fam.key))) {
    const endurance = e.category === 'cardio';
    const stretch = e.category === 'stretching';
    return {
      feel: endurance ? 'Keep your breathing and rhythm steady.' : stretch ? 'Aim for gentle tension in a comfortable range.' : 'Focus on control throughout the movement.',
      setup: [e.steps[0]],
      cues: e.steps.length > 1 ? e.steps.slice(1) : ['Check your position before each repetition.'],
      mistakes: [stretch ? 'Forcing the stretch or bouncing.' : 'Losing your starting alignment as you tire.'],
      tempo: endurance ? 'Choose a pace you can sustain.' : stretch ? 'Move gradually and keep breathing.' : 'Practise the sequence before adding speed or load.',
    };
  }
  const base = fam?.c ?? BY_MUSCLE.default;
  const extra = EXTRA[e.id] ?? {};
  const isLift = !['stretching', 'cardio', 'plyometrics'].includes(e.category);
  const gear = gearOf(e);
  const gearNote = isLift && gear && GEAR_NOTES[gear] ? [GEAR_NOTES[gear]] : [];
  return {
    feel: base.feel,
    setup: [...(extra.setup ?? []), ...base.setup, ...gearNote],
    cues: [...(extra.cues ?? []), ...base.cues],
    mistakes: [...base.mistakes, ...(extra.mistakes ?? [])],
    tempo: base.tempo,
  };
}

/** For tests: which family name an exercise falls into. */
export function coachingFamily(e: Exercise): string {
  return familyFor(e)?.key ?? 'default';
}
