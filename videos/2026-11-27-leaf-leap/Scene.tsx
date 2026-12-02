// Composes one frame: the title poster, the game (the yard under the camera,
// then the HUD and caption), the end poster, and the wipes between them.

import type {FC} from 'react';
import type {FrameProps} from '../../lib/video';
import {EndPoster, TitlePoster, Wipe} from './art/Posters';
import {World} from './art/World';
import {Caption, Hud} from './Hud';
import {T, camera} from './timeline';

export const LeafLeapFrame: FC<FrameProps> = ({frame, width, height}) => {
  let scene;
  if (frame < T.titleWipe) scene = <TitlePoster frame={frame} width={width} height={height} />;
  else if (frame < T.endWipe) {
    scene = (
      <>
        <World cam={camera(frame, width)} width={width} height={height} frame={frame} />
        <Hud frame={frame} />
        <Caption frame={frame} />
      </>
    );
  } else scene = <EndPoster frame={frame} width={width} height={height} />;
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
      <rect x={0} y={0} width={width} height={height} fill="#f8e9cc" />
      {scene}
      <Wipe frame={frame} at={T.titleWipe} width={width} height={height} />
      <Wipe frame={frame} at={T.endWipe} width={width} height={height} />
    </svg>
  );
};
