// Adapted from urcraft/au-herning-interior b20891b2aea8aa03158e76cc7942398a2d394eb9.
// See SOURCE.md for provenance and changes.



// Coordinates sampled from the 2025 municipal plan, rendered at 1.5 px/pt.
// 1:200 on an A3 PDF: 200 * 25.4 / 72 / 1000 / 1.5 metres per pixel.
export const PLAN_METRES_PER_PIXEL = 0.047037037;
export function fromPlan([u, v]        )         {
  const a = 21.8 * Math.PI / 180;
  const du = u - 730, dv = v - 500;
  return [(Math.sin(a)*du + Math.cos(a)*dv)*PLAN_METRES_PER_PIXEL,
    (-Math.cos(a)*du + Math.sin(a)*dv)*PLAN_METRES_PER_PIXEL];
}











export const buildingConfig                 = {
  ceilingHeight: 9.1, galleryHeight: 4.15,
  auditorium: { centre: fromPlan([292,681]), radius: 8.85, height: 8.42, doorWidth: 1.65, doorHeight: 2.15 },
  columnRadius: .19,
  columns: [
    ...Array.from({length:4},(_,r)=>Array.from({length:3},(_,c)=>
      fromPlan([577.5+142*c+47.5*r,364-56.5*c+118.5*r]))).flat(),
    fromPlan([435.5,420.5]),fromPlan([293.5,477]),fromPlan([393.5,833]),
  ],
  footprint: [[150,452],[484,321],[554,321],[872,236],[1046,643],[950,683],[960,773],[749,861],[554,952],[371,977],[337,885],[210,883],[90,760],[90,624]],
  lowerStairCount: 11, upperStairCount: 13,
};
