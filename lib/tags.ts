// The curated list of tags a video can carry. Adding a tag means adding it
// here, with a label and a one-line description for its tag page; the type
// checker rejects any tag a video uses that isn't listed.

export const TAGS = {
  game: {label: 'Game', description: 'Footage in the style of a video game.'},
  'side-scroller': {label: 'Side-scroller', description: 'Seen from the side, with the action moving across the screen.'},
  'top-down': {label: 'Top-down', description: 'Seen from directly above.'},
  '3d': {label: '3D', description: 'Modelled and rendered in 3D (in Blender and Godot) rather than drawn in 2D.'},
  simulation: {label: 'Simulation', description: 'The action is played out by a small game simulation rather than animated by hand.'},
  scripted: {label: 'Scripted', description: 'The action is choreographed by hand, shot by shot.'},
  previs: {label: 'Previs', description: 'A pre-visualisation of how a game would look and play, made to show an idea.'},
  inspiration: {label: 'Inspiration', description: 'An original game abstracted from a game we love, which the video names as its inspiration.'},
  'synth-music': {label: 'Synth music', description: 'The score is synthesized in code.'},
  explainer: {label: 'Explainer', description: 'The otter host explains (or tries to explain) a topic.'},
} as const satisfies Record<string, {label: string; description: string}>;

export type Tag = keyof typeof TAGS;
