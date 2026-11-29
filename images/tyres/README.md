# Product pattern images

The website loads images only after a customer taps **View**.

## Folder and filename rule

Upload one image per tyre pattern/model (not one per size):

- Apollo: `/images/tyres/apollo/<pattern-slug>.webp`
- DRF Rider Maxx tubes/flaps: `/images/tyres/drf-rider-maxx/<valve-or-product-slug>.webp`

Use lowercase, hyphen-separated filenames. WebP is preferred; the viewer also tries `.jpg`, `.jpeg`, and `.png` automatically.

Examples:
- Apollo ActiGrip R1: `/images/tyres/apollo/actigrip-r1.webp`
- Apollo Tramplr XR: `/images/tyres/apollo/tramplr-xr.webp`
- DRF TR29: `/images/tyres/drf-rider-maxx/tr29.webp`

The image key is generated from the product model/pattern. Different sizes with the same pattern share the same image. For DRF tube products, the valve designation in parentheses (such as TR13, TR29, TR218A, or V1-08-1) is used as the shared key where available.

If a file is not uploaded yet, the modal displays **Image coming soon** instead of a broken image.

Do not rename the folders or use SKU-based filenames. Keep image files small and use a centered product/tread photo with a neutral background where possible.

## Current catalogue upload checklist

The following pattern/model keys are present in the current active catalogue. Upload these files when you have the photos. Sizes that share a pattern use the same file.

### Apollo tyres

Folder: `/images/tyres/apollo/`

- `actigrip-f6.webp`
- `actigrip-f8.webp`
- `actigrip-r1.webp`
- `actigrip-r2.webp`
- `actigrip-r4.webp`
- `actigrip-r6.webp`
- `actigrip-r8.webp`
- `actigrip-rm.webp`
- `actigrip-s3.webp`
- `actigrip-s4.webp`
- `actigrip-s5.webp`
- `actigrip-s7.webp`
- `actigrip-s8.webp`
- `actisteer-f1.webp`
- `actisteer-f7.webp`
- `actisteer-fm.webp`
- `actizip-f2.webp`
- `actizip-f3.webp`
- `actizip-f5.webp`
- `actizip-r5.webp`
- `actizip-s1.webp`
- `actizip-s2.webp`
- `actizip-s5.webp`
- `actizip-s6.webp`
- `alpha-h1.webp`
- `alpha-s1.webp`
- `bhim-lug.webp`
- `bhim-rib.webp`
- `cargos-l.webp`
- `endumaxx-lt.webp`
- `tramplr-st.webp`
- `tramplr-xr.webp`
- `tri-star-l.webp`
- `tri-star-r.webp`
- `tri-star-sl.webp`
- `tristar-e.webp`
- `wav.webp`

### DRF Rider Maxx tubes and flaps

Folder: `/images/tyres/drf-rider-maxx/`

- `js2.webp`
- `kolos-4-bend.webp`
- `tr13.webp`
- `tr13e.webp`
- `tr14.webp`
- `tr15.webp`
- `tr29.webp`
- `tr75a.webp`
- `tr76a.webp`
- `tr77a.webp`
- `tr78a.webp`
- `tr175a.webp`
- `tr179a.webp`
- `tr218a.webp`
- `trj1175c.webp`
- `v1-08-1.webp`
- `v1-08-3.webp`
- `flap.webp`

Use `.webp` as the preferred extension. The viewer automatically checks `.jpg`, `.jpeg`, and `.png` if the WebP file is not present. The Apollo and DRF lists above are based on the current active product names in Supabase; if new models are added later, the same naming rule applies.
