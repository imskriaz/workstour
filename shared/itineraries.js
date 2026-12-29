// A visit may follow a product, a sample, or a returned material. Each consecutive
// pair is an actual directed transfer in process.js, including the optional branches.
export const ITINERARIES = [
  {
    id: "cotton",
    name: "Cotton jersey to packed T-shirt",
    floors: [
      1, 2, 3, 4, 5, 6, 12, 19, 21, 22, 25, 27, 30, 32, 33, 34, 40, 47, 48, 49,
      50, 51, 64,
    ],
  },
  {
    id: "denim",
    name: "Woven bottoms via laundry",
    floors: [
      6, 23, 16, 17, 19, 21, 25, 27, 30, 31, 33, 37, 40, 41, 43, 44, 46, 47, 48,
      49, 50, 51, 64,
    ],
  },
  { id: "jute", name: "Jute bale to packed hessian", floors: [7, 8, 9, 64] },
  {
    id: "filament",
    name: "Filament to warp knit",
    floors: [10, 11, 15, 19, 21, 24, 25, 27],
  },
  {
    id: "trim",
    name: "Woven care labels to packing",
    floors: [52, 55, 34, 40, 47, 48, 49, 50, 51, 64],
  },
  {
    id: "recovery",
    name: "Cutting scrap to nonwoven web",
    floors: [32, 64, 18, 19],
  },
  {
    id: "water",
    name: "Process water and effluent return",
    floors: [63, 43, 63],
  },
];
