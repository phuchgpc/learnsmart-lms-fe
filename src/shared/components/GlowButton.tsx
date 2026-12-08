import {useEffect, useRef} from 'react';
import {Button, type ButtonProps} from '@astryxdesign/core/Button';
import {HStack} from '@astryxdesign/core/HStack';
import {cn} from '@/lib/cn';
import {startStarBorder} from '@/shared/motion/starBorder';

export type GlowButtonProps = Omit<ButtonProps, 'variant'>;

/**
 * The learner's main call to action ("Bắt đầu học", "Học tiếp"): the black primary pill, larger
 * and bold, with a light in the group's brand color running around its border at a steady speed
 * (a press sends pulses both ways). See shared/motion/starBorder.
 */
export function GlowButton({className, ...props}: GlowButtonProps) {
  const rootRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    const canvas = canvasRef.current;
    if (!root || !canvas) return;
    return startStarBorder(root, canvas, {
      colorToken: '#ffffff',
      duration: 4,
      thickness: 3,
      trailLength: 1,
      glow: 1,
    });
  }, []);

  return (
    <HStack ref={rootRef} className="relative isolate w-fit rounded-full">
      <Button
        variant="primary"
        className={cn('rounded-full px-6 py-8 text-lg font-bold', className)}
        {...props}
      />
      {/* The light: 48px of room on every side for its glow; clicks go through to the button. */}
      <canvas ref={canvasRef} aria-hidden className="star-border-canvas z-10" />
    </HStack>
  );
}
