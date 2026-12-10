import { createContext, useContext, type ComponentProps } from 'react';

/** 'low' on phones and weak GPUs: decorative lights are skipped there. */
export const RenderQualityContext = createContext<'high' | 'low'>('high');

export function useRenderQuality() {
  return useContext(RenderQualityContext);
}

/**
 * A light that only adds atmosphere. Each point light costs every lit pixel,
 * so low quality drops these and keeps the few that carry the scene.
 * Quality is fixed per session, so the light count never changes at runtime
 * (which would force three.js to recompile every shader).
 */
export function DecorLight(props: ComponentProps<'pointLight'>) {
  return useRenderQuality() === 'high' ? <pointLight {...props} /> : null;
}
