export type HtmlTagName =
  | 'div'
  | 'section'
  | 'header'
  | 'nav'
  | 'main'
  | 'footer'
  | 'article'
  | 'h1'
  | 'h2'
  | 'h3'
  | 'p'
  | 'span'
  | 'a'
  | 'button'
  | 'input'
  | 'textarea'
  | 'select'
  | 'label'
  | 'img'
  | 'hr'
  | 'form';

export type ToolType =
  | 'select'
  | 'div'
  | 'button'
  | 'text'
  | 'input'
  | 'image'
  | 'badge';

export type ViewportPreset = 'desktop' | 'tablet' | 'mobile';

export type AnimationPreset =
  | 'none'
  | 'fadeIn'
  | 'slideUp'
  | 'slideDown'
  | 'scaleIn'
  | 'pulse'
  | 'float'
  | 'bounceIn'
  | 'shimmer'
  | 'shake'
  | 'spin';

export interface ElementAnimation {
  preset: AnimationPreset;
  duration: number; // seconds
  delay: number; // seconds
  timing: 'ease' | 'ease-in' | 'ease-out' | 'ease-in-out' | 'linear' | 'cubic-bezier(0.16, 1, 0.3, 1)';
  iteration: '1' | '2' | 'infinite';
}

export interface CssStyleMap {
  // Layout & Positioning
  display?: string;
  position?: 'static' | 'relative' | 'absolute' | 'fixed';
  left?: string;
  top?: string;
  zIndex?: string;
  width?: string;
  height?: string;
  minHeight?: string;
  maxWidth?: string;
  padding?: string;
  margin?: string;
  overflow?: string;

  // Flex & Grid
  flexDirection?: 'row' | 'column' | 'row-reverse' | 'column-reverse';
  justifyContent?: 'flex-start' | 'center' | 'flex-end' | 'space-between' | 'space-around';
  alignItems?: 'stretch' | 'flex-start' | 'center' | 'flex-end';
  flexWrap?: 'nowrap' | 'wrap';
  gap?: string;
  gridTemplateColumns?: string;

  // Appearance
  backgroundColor?: string;
  backgroundImage?: string;
  backdropFilter?: string;
  color?: string;
  opacity?: string;
  borderWidth?: string;
  borderStyle?: 'none' | 'solid' | 'dashed' | 'dotted';
  borderColor?: string;
  borderRadius?: string;
  boxShadow?: string;
  cursor?: string;

  // Typography
  fontFamily?: string;
  fontSize?: string;
  fontWeight?: string;
  lineHeight?: string;
  letterSpacing?: string;
  textAlign?: 'left' | 'center' | 'right';
  textDecoration?: string;

  // Transitions & Transforms
  transform?: string;
  transition?: string;
}

export interface InteractiveCssMap {
  backgroundColor?: string;
  backgroundImage?: string;
  color?: string;
  borderColor?: string;
  boxShadow?: string;
  transform?: string;
  opacity?: string;
}

export interface HtmlElementNode {
  id: string;
  name: string; // Photoshop-style layer display name
  tag: HtmlTagName;
  className: string; // CSS class name without dot
  text?: string;
  attributes?: {
    href?: string;
    placeholder?: string;
    type?: string;
    src?: string;
    alt?: string;
    options?: string; // comma-separated for <select>
  };
  visible: boolean;
  locked: boolean;
  styles: CssStyleMap;
  hoverStyles?: InteractiveCssMap;
  activeStyles?: InteractiveCssMap;
  animation?: ElementAnimation;
  children: HtmlElementNode[];
}

export interface CanvasArtboardSettings {
  backgroundColor: string;
  backgroundImage?: string;
  minHeight: number;
  fontFamily: string;
  padding: string;
}

export interface StudioProject {
  id: string;
  title: string;
  artboard: CanvasArtboardSettings;
  rootElements: HtmlElementNode[];
}
