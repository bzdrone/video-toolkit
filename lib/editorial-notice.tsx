import type {FC} from 'react';
import type {FrameProps} from './video';

/** Add a persistent editorial warning without changing the underlying scene. */
export const withUnverifiedNotice = (Scene: FC<FrameProps>): FC<FrameProps> =>
  function UnverifiedFrame(props) {
    const {width, height} = props;
    const vertical = height > width;
    const barHeight = vertical ? 128 : 88;
    const size = vertical ? 27 : 30;
    return (
      <svg xmlns="http://www.w3.org/2000/svg" width={width} height={height}>
        <Scene {...props} />
        <rect x={0} y={height - barHeight} width={width} height={barHeight} fill="#211e1b" />
        <text x={width / 2} y={height - barHeight + size + 12} fill="#fff" fontFamily="Arial, sans-serif" fontWeight="bold" fontSize={size} textAnchor="middle">
          EXPERIMENT · UNVERIFIED AI-ASSISTED DIALOGUE
        </text>
        <text x={width / 2} y={height - barHeight + size * 2 + 22} fill="#fff" fontFamily="Arial, sans-serif" fontSize={size - 2} textAnchor="middle">
          Not a reliable account of events
        </text>
      </svg>
    );
  };
