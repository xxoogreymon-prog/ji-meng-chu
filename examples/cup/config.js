window.DREAM = {
  scene: 'cup', style: 'photo-blend',
  width: 1080, height: 1440, duration: 8.4, fps: 60, seed: 1224,
  mode: 'launch', ignite: .38, rise: .96, period: 2.15, life: 1.76,
  x: .493, y: .221, radius: .312, density: 1.17, gravity: .28,
  inkLight: 1, fireLight: .94, ribbonWidth: 1.43, glintSize: 1.03,
  sun: '#ffce47', coral: '#ff575e', aqua: '#1fc9b4', violet: '#498afa',
  trail: 1, ripple: 1, twilight: .34,
  // Launch points are on the water. Offsets are relative to the main burst.
  shots: [
    {round:0, delay:0, from:[0.48,(701+5*Math.sin(0))/ (4000/3)], offset:[0,0],
      size:1, lifeScale:1, riseScale:1, hue:'coral'},
    {round:1, delay:0, from:[0.463,(701+5*Math.sin(2))/ (4000/3)], offset:[-0.216,0.049],
      size:0.65, lifeScale:0.86, riseScale:0.9, hue:'aqua'},
    {round:1, delay:0.32, from:[0.508,(701+5*Math.sin(4))/ (4000/3)], offset:[0.195,0.006],
      size:0.81, lifeScale:0.98, riseScale:1.06, hue:'violet'},
    {round:2, delay:0, from:[0.487,(701+5*Math.sin(6))/ (4000/3)], offset:[0.006,-0.009],
      size:1.04, lifeScale:1.12, riseScale:1.03, hue:'sun'},
    {round:2, delay:0.36, from:[0.458,(701+5*Math.sin(8))/ (4000/3)], offset:[-0.265,0.105],
      size:0.49, lifeScale:0.84, riseScale:0.84, hue:'coral'},
    {round:2, delay:0.52, from:[0.519,(701+5*Math.sin(10))/ (4000/3)], offset:[0.277,0.079],
      size:0.52, lifeScale:0.86, riseScale:0.87, hue:'aqua'}
  ],
  grain: .32, fiber: .11, glow: .34
};
