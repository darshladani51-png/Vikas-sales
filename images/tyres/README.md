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
