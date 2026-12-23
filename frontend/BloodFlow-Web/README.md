# BloodFlow · IV transition

Run the isolated demo with Node 22.12+ and npm.

    npm ci
    npm run dev

The default demo shows only the IV transition. Use the Full journey link for all six sections. The header and copy are demo scaffolding. Only the animation component needs to go into your page.

## Add to an existing React homepage

1. Install the matching dependency with `npm install three@0.180.0`.
2. Copy src/BloodFlow3D.jsx and src/gpu.js together into the React project. Copy public/bloodflow into its public folder. For the IV section alone, only iv.webp and 32.webp through 42.webp are needed. Keep the filenames. For subfolder hosting pass the correct asset directory in base, including its trailing slash.
3. Use this in the existing story between bag and heartbeat. Keep existing copy on the left. If there is already a tall scroll section, pass its ref directly and skip the extra outer section.

    import React, { useRef } from 'react';
    import BloodFlow3D from './BloodFlow3D.jsx';

    export function DonationToRecipient() {
      const track = useRef(null);
      return (
        <section ref={track} className="iv-track">
          <div className="iv-stage">
            <BloodFlow3D trackRef={track} ivOnly />
          </div>
        </section>
      );
    }

    .iv-track { height: 300vh; }
    .iv-stage { position: sticky; top: 0; height: 100svh; display: grid;
      align-items: center; width: min(55%, 90svh); margin-left: auto; }
    @media(max-width:760px) { .iv-stage { width: min(100%, 90svh); margin: auto; } }
    @media(prefers-reduced-motion: reduce) { .iv-track { height: auto; }
      .iv-stage { position: static; height: auto; } }

Avoid clipping ancestors that break CSS sticky positioning. For one continuous sequence omit ivOnly and use a taller track (the demo uses 700vh). Do not mount both versions on the same page. Leave urgent requests and donor search outside the scroll section.

## How it works

The Blender master is 47 seconds at 30 fps. The IV interval starts near 29 seconds with the heartbeat trace starting at 38.6 seconds. Web assets are 384 × 360 cropped previews at 10 samples per second, packed nine per WebP. A Three.js shader blends between adjacent samples at display refresh while scrolling. No live meshes, lighting, Blender files or video decoding on the page. Fast motion may show blended outlines. Small screens use Canvas 2D. Reduced motion and Save-Data use a poster. The title and text stay in HTML. The visuals are illustrative.

Build with npm run build. For a standalone demo publish dist on a static host at the root URL. For integration use the parent app's build instead. Serve WebP files as image/webp. Update the asset path when changing files behind long cache lifetimes.
