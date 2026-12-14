import {normalize, samples, shape, type Buf} from '../../lib/audio/dsp';
import {explosion} from '../../lib/audio/sfx';
import {defineSoundPack, type SoundClip} from '../../lib/sound-pack';
import {alarmPulse, alarmTone, canopy, carMotor, chime, door, footstep, gateCrash, ignition, jetSound, mpTone, policeTone, routeTick, tyres, wipe} from '../../lib/wheels-up/audio';
import {BLASTS, T} from '../../lib/wheels-up/timeline';

// Roll the extra filter warm-up / noise overlap across the join. A complementary
// raised cosine preserves the level of phase-aligned oscillators.
function loop(seconds: number, source: (duration: number) => Buf, gain: number, description: string): SoundClip {
  return {
    gain, description, loop: true,
    render: () => {
      const n = samples(seconds);
      const raw = source(seconds + 0.08);
      const overlap = raw.length - n;
      for (let i = 0; i < overlap; i++) {
        const w = 0.5 - 0.5 * Math.cos(Math.PI * i / overlap);
        raw[i] = raw[i] * w + raw[n + i] * (1 - w);
      }
      return normalize(raw.subarray(0, n));
    },
  };
}

function shot(source: () => Buf, gain: number, description: string): SoundClip {
  return {
    gain, description,
    render: () => {
      const buf = source();
      const fade = Math.min(samples(0.08), Math.floor(buf.length / 3));
      for (let i = 0; i < fade; i++) buf[buf.length - 1 - i] *= (i / fade) ** 2;
      return normalize(buf);
    },
  };
}

const motor = (hz: number) => (duration: number) => carMotor(duration, () => (hz - 38) / 46);
const jet = (burn: number, height: number) => (duration: number) =>
  jetSound(duration, () => 1, () => burn, () => height, () => 1, 0);

export default defineSoundPack({
  title: 'Wheels Up effects',
  summary: 'Engine, pursuit, boarding and flight sounds from the Wheels Up previs. Continuous sounds loop independently of the route.',
  clips: {
    'engine-idle': loop(2, motor(38), 0.09, 'Low growl while stopped.'),
    'engine-drive': loop(2, motor(60), 0.13, 'Mid-gear growl for driving.'),
    'engine-rev': loop(2, motor(84), 0.16, 'Top of a gear before shifting.'),
    'police-siren': loop(2.4, policeTone, 0.07, 'One full rise and fall of the cruiser wail.'),
    skid: shot(() => shape(tyres(0.8), t => Math.sin(Math.PI * t / 0.8)), 0.22, 'Tyres sliding through a turn.'),
    'gate-crash': shot(gateCrash, 0.8, 'Barrier impact, splinters and metal ring.'),
    'base-alarm': loop(1, d => shape(alarmTone(d), alarmPulse), 0.06, 'Rising alarm with a short quiet gap.'),
    'mp-siren': loop(3.6, d => mpTone(d), 0.05, 'Five high-low cycles for the jeep.'),
    door: shot(door, 0.44, 'Car door closing.'),
    'step-a': shot(() => footstep(T.outOfCar + 4), 0.35, 'First footfall on concrete.'),
    'step-b': shot(() => footstep(T.outOfCar + 8), 0.35, 'Alternate footfall on concrete.'),
    canopy: shot(() => {
      const buf = new Float32Array(samples(1));
      canopy(buf, 0);
      return buf;
    }, 0.7, 'Canopy motor and latch.'),
    spool: shot(() => jetSound(2.1, t => Math.min(1, t / 2), () => 0, () => 0, () => 1, 0), 0.28, 'Turbine start before taxi.'),
    taxi: loop(3, jet(0, 0), 0.18, 'Steady turbine and ground rumble.'),
    ignition: shot(ignition, 0.65, 'Low boom as the afterburner lights.'),
    burner: loop(4, jet(1, 0), 0.34, 'Full-power runway roar.'),
    blast: shot(() => explosion(4.5, 2.2, BLASTS[0].f), 0.57, 'In-game explosion with debris.'),
    cruise: loop(6, jet(0, 1), 0.23, 'Wind and distant turbine at altitude.'),
    boost: loop(6, jet(1, 1), 0.29, 'Airborne full power with wind.'),
    wipe: shot(() => wipe(T.titleEnd - 10), 0.5, 'Transition into the chase or route map.'),
    'route-tick': shot(routeTick, 0.12, 'Short tick as the route is traced.'),
    chime: shot(() => {
      const buf = new Float32Array(samples(2.5));
      chime(buf, 0);
      return buf;
    }, 0.35, 'Three-tone destination reveal.'),
  },
});
