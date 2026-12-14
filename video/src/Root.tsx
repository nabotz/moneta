import {Composition} from 'remotion';
import {MonetaDemo} from './MonetaDemo';
import {calculateMetadata, defaultProps, FPS, totalFrames} from './timeline';

export function Root() {
  return (
    <Composition
      id="MonetaDemo"
      component={MonetaDemo}
      fps={FPS}
      width={1920}
      height={1080}
      defaultProps={defaultProps}
      durationInFrames={totalFrames(defaultProps.scenes)}
      calculateMetadata={calculateMetadata}
    />
  );
}
