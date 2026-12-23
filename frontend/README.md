# BloodFlow · Continuous parallax homepage

## Run the interactive demo

Use Node 22.12+ and npm. In this directory run `npm ci` and `npm run dev`. For a production check use `npm run build` then `npm run preview`. The adjacent standalone HTML preview can also run offline after download. The example has no backend. Links to app routes open a preview dialog. FAQ, mobile menu and section navigation work locally.

## Integrate into DonorConnect

1. Preserve the existing branch and uncommitted work. Copy only the **src/Home** directory into **frontend/src/features/public/components/JourneyHome**. Keep your own package.json, main.jsx and router. The app already uses React and three 0.180.0. No GSAP, video player or sprite assets are required.
2. In **frontend/src/features/public/pages/LandingPage.jsx**, import JourneyHome from '../components/JourneyHome'. Render <JourneyHome hospitalsHref="/map" /> on the homepage. Replace the previous HeroSection and homepage storytelling blocks so the old 650vh sticky renderer is never mounted at the same time. This component includes the FAQ. Retain the existing site navbar and footer once each. It omits the demo header and footer by default. For the exact visual treatment use showHeader and showFooter, pass existing account controls via account and avoid rendering duplicate chrome. Verify the staff route in your router before adopting the sample footer.
3. Keep /donors and /requests available. If the old navigation targets #find-donor and #nearby-requests, point those links to the corresponding functional routes or keep their original sections with those IDs. Do not remove existing routes or backend functionality. The new landing anchors are #hospitals, #how-it-works and #faq. Replace /map with the real hospital directory if different. Pass faqItems as pairs of [question, answer] for approved copy. Confirm the 5 km, hospital verification and data privacy claims against your actual feature set before publishing.
4. Do not set preview in the real app. For a client-side router, change internal href links to your project's Link component with the existing route handlers. Keep your auth controls, location logic and emergency pages unchanged.
5. The shared canvas uses fixed positioning. Keep it outside permanently transformed or clipped layout parents. If a route transition leaves a CSS transform on the root, clear that transform when the entrance animation finishes. The component must be full width.
6. Test desktop, phone, keyboard navigation, scrolling both ways, resizing and reduced motion. Run your app's production build. To roll back, unmount JourneyHome and restore your existing landing composition.

## Design and rendering

The four visual chapters share a sticky viewport. Normal scrolling drives one reversible Three.js timeline, without trapping wheel or touch events. It moves the same lead cell between chapters with a perspective camera and a particle trail, while the copy, terrain and supporting objects move at separate rates. The skip link leads to the final action buttons. FAQ and footer remain in normal page flow.

If you already have a sticky 80px navbar set .bfh { --bf-nav: 80px; } in your application. Avoid applying any previous 650vh wrapper. The new .bfh-track defines its own travel distance using --travel in page.css. The desktop distance is 360svh and the mobile distance is 300svh. You can tune the travel distance without changing the normalized animation keys in world.js. Use scroll positions 0%, 31%, 58% and 88% to inspect each chapter. Check at 18%, 44% and 70% for transitions.

Screens shorter than 565 CSS pixels use the normal page layout to keep content accessible. Native 3D red cells rotate at different depths and move with scroll. A procedural vessel shader, depth-separated terrain contours, location spheres, rings, rotating wireframes, sparks, 3D tubing and a deforming liquid mesh share one WebGL renderer. The generated discovery and connection backdrops supply some of the fine detail. This is a hybrid design. The IV sequence remains in the separate Blender project. The layout follows the reference with a donation bag leading straight into the heartbeat and CTAs.

The shared renderer is dynamically imported by the standard Vite build. Reduced motion, Save-Data and unavailable WebGL use the four-panel WebP illustration. The standalone HTML inlines all dependencies for offline viewing. No live hospital data or donor information is embedded. Inter license is included.
