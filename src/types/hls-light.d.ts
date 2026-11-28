/**
 * hls.js ships no types for its "light" entry (no subtitles, alternate audio or DRM — none of
 * which the lessons use). Same API as the full build.
 */
declare module 'hls.js/light' {
  import Hls from 'hls.js';
  export default Hls;
}
