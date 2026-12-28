---
name: silom-motion
description: Work on DragonBones poses, Motion Kit baking, reel pace, bonus stories, Sunlight and Flight shaders, music or SFX. Use for แอนิเมชัน แสง เสียง จังหวะ and ท่าทาง.
---

# Motion and sound

Read [the scene map and asset workflow](../../../docs/development.md) and the [motion studies](../../../memory/silom/README.md). Pick the scene's source in [Cocos assets](../../../studio/previews/silom-creator/assets/).

1. Trace the input, anticipation, hit, readable hold, collection and return to play. Identify the Cocos node, the pose, the visual cue and its sound. Compare a normal-speed recording before adjusting timing. Turbo and reduced motion must still show the reward and settle once.
2. Use `Kit.step` and `SilomCast.step` for timing. The rig advances once per frame. Attach the effect to the hand, trunk or blaster instead of moving a flat portrait. Preserve the fixed camera. For the three-power story, give each contributor a distinct cue.
3. Shape the light around the amount. Use `Sunlight.effect` for halos, rings, stars, rays or plumes and `Flight.effect` for moving sprites. Keep the gold pile readable after the number clears. Review at least one early skip, a full playback and the next transition.
4. For bone changes read [Motion Kit](../../../studio/tools/motion-kit/README.md) and [the cast source](../../../studio/previews/silom/cast/). Check the 36 baked character clips and the separate blaster and festival atlases. Ordinary play uses prepared assets.
5. For audio, start at `Sound.ts` and the event caller. Check the five reel stops, coin arrival, award and return to the theme. Test from START with Music and SFX toggled independently. Use existing clips by default. Magnific is the owner's choice for newly commissioned original audio. Confirm new charges separately.

Run `npm test`, then rebuild and use `npm run qa -- spin`, `practice`, `purchase` or `menus` as relevant. Compare the actual changed flow in normal time and report which scenes, viewports and audio paths were verified.
