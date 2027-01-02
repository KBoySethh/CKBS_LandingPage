/** Words around the 3D machine viewer. */
export const viewer = {
  /** Shown while a dust cover stands in for the machine. */
  covered: 'This shape is a placeholder, not a CKBS machine.',
  /** Shown with a model we made ourselves. */
  fromPhotos: '3D model made from photos. Small details may differ.',
  hint: 'Drag to turn',
  reset: 'Show the front',
  turnLeft: 'Turn left',
  turnRight: 'Turn right',
  close: 'Close',
  /** For screen readers. */
  turntable: 'Turn the machine with the left and right arrow keys',
  degrees: (degrees: number) => `${degrees} degrees`,
  part: (number: number, title: string) => `Part ${number}: ${title}`,
};
