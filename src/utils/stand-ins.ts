// Temporary. The import file in studio/ still names the grey boxes, so their photos and descriptions stand here.
// Remove this file, and its use in content.ts, once the import file names the photos itself. Pictures from Sanity never pass here.

/** Grey box in the import file: [photo, what the photo shows]. "Engineering" has no photo. */
const PHOTOS: Record<string, [name: string, alt: string]> = {
  hero: ["home-hero", "Stacked square steel tubes, seen from the end"],
  "hero-phone": ["home-hero-mobile", "Stacked square steel tubes, seen from the end"],
  "category-ms": ["category-ms", "Steel sections on racks in a hall"],
  "category-gi": ["category-gi", "Galvanized steel tubes"],
  "category-stainless": ["category-stainless", "Bundle of shiny round tubes"],
  "category-aluminium": ["category-aluminium", "Two metal coils on a lorry"],
  "category-heavy-pipes": ["category-heavy-pipes", "Large flanged steel pipes on the ground"],
  "category-special-shapes": ["category-special-shapes", "Round and square tubes under a metal roof"],
  "product-universal-beams": ["product-universal-beams", "Steel beams bolted together on a building"],
  "product-h-beam": ["product-h-beam", "Workers lowering a steel beam onto a lorry"],
  "product-i-beams": ["product-i-beams", "Large steel girder in an industrial hall"],
  "product-channel": ["product-channel", "Stacked steel sections, close up"],
  "industry-fabrication": ["industry-fabrication", "Welder working on a steel beam"],
  "industry-contracting": ["industry-contracting", "Two workers among reinforcing bars"],
  "industry-oil-gas": ["industry-oil-gas", "Refinery with chimneys"],
  "industry-petrochemical": ["industry-petrochemical", "Round white storage tanks"],
  "industry-pipelines": ["industry-pipelines", "Welder on a large pipeline"],
  "custom-sizes": ["custom-shapes", "Racks of square and rectangular tubes"],
  stockyards: ["stockyard", "Stacked steel pipes beside a gantry crane"],
  "yard-1": ["strip-crane", "Stacked steel angles"],
  "yard-2": ["strip-beams", "Bundles of round metal bars, blurred people behind"],
  "yard-3": ["strip-pipes", "Stacked round steel pipes"],
  "yard-4": ["strip-plates", "Row of thick dark metal plates"],
};

export const standIn = (src: string) => {
  const [name, alt] = PHOTOS[/\/placeholder-([\w-]+)\.svg$/.exec(src)?.[1] ?? ""] ?? [];
  return name ? { src: `/assets/images/placeholder-${name}.webp`, alt } : undefined;
};
