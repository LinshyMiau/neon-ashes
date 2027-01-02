# Building generator visual review — 2 January 2027

These captures accompany the post-Step-4 rendering and fitting corrections. They show all 14 buildings configured in Floodline, at their authored/generated exterior approach positions.

**Capture size:** every full-scene PNG is 412×892 physical pixels. Captures use the project page renderer in a 412×892 portrait viewport, with the app-install hint dismissed so it does not cover roof details. These are browser-rendered review images, not real-device photographs.

## Full-scene review

The compact sheets show all buildings; open an individual PNG for the full 412×892 capture.

- [Buildings 1–7 contact sheet](full-contact-sheet-1.png)
- [Buildings 8–14 contact sheet](full-contact-sheet-2.png)

| Building | Full scene | Enlarged roof crop |
|---|---|---|
| Old Station Office | [412×892 PNG](buildings/00-old-station-office.png) | [Roof crop](crops/roofs/00-old-station-office-roof.png) |
| Shuttered Clinic | [412×892 PNG](buildings/01-shuttered-clinic.png) | [Roof crop](crops/roofs/01-shuttered-clinic-roof.png) |
| Floodline Flat | [412×892 PNG](buildings/02-floodline-flat.png) | [Roof crop](crops/roofs/02-floodline-flat-roof.png) |
| Records Annex | [412×892 PNG](buildings/03-records-annex.png) | [Roof crop](crops/roofs/03-records-annex-roof.png) |
| East Storage Block | [412×892 PNG](buildings/04-east-storage-block.png) | [Roof crop](crops/roofs/04-east-storage-block-roof.png) |
| West Floodline Housing | [412×892 PNG](buildings/05-west-floodline-housing.png) | [Roof crop](crops/roofs/05-west-floodline-housing-roof.png) |
| North Market Hall / Motel | [412×892 PNG](buildings/06-north-market-hall.png) | [Roof crop](crops/roofs/06-north-market-hall-roof.png) |
| Lower West Residences | [412×892 PNG](buildings/07-lower-west-residences.png) | [Roof crop](crops/roofs/07-lower-west-residences-roof.png) |
| North Power Kiosk | [412×892 PNG](buildings/08-north-power-kiosk.png) | [Roof crop](crops/roofs/08-north-power-kiosk-roof.png) |
| Civic Service Workshop | [412×892 PNG](buildings/09-civic-service-workshop.png) | [Roof crop](crops/roofs/09-civic-service-workshop-roof.png) |
| Lower West Substation | [412×892 PNG](buildings/10-lower-west-substation.png) | [Roof crop](crops/roofs/10-lower-west-substation-roof.png) |
| East Transit Depot | [412×892 PNG](buildings/11-east-transit-depot.png) | [Roof crop](crops/roofs/11-east-transit-depot-roof.png) |
| Lower East Residences | [412×892 PNG](buildings/12-lower-east-residences.png) | [Roof crop](crops/roofs/12-lower-east-residences-roof.png) |
| Lower East Market | [412×892 PNG](buildings/13-lower-east-market.png) | [Roof crop](crops/roofs/13-lower-east-market-roof.png) |

## Roof inspection

- [All 14 enlarged roof crops](crops/roof-contact-sheet.png)
- Individual crops are in crops/roofs/; they are derived from the matching full-scene PNG and enlarged with nearest-neighbour scaling.

## Air-conditioning inspection

- [All four AC closeups](crops/ac-unit-contact-sheet.png)
- [All four AC/porch clearance views](crops/ac-clearance-contact-sheet.png)

| Building | AC closeup | Porch clearance view |
|---|---|---|
| Floodline Flat | [AC closeup](crops/ac-units/02-floodline-flat-ac.png) | [AC + porch](crops/ac-clearance/02-floodline-flat-ac-porch-fit.png) |
| North Market Hall / Motel | [AC closeup](crops/ac-units/06-north-market-hall-ac.png) | [AC + porch](crops/ac-clearance/06-north-market-hall-ac-porch-fit.png) |
| East Transit Depot | [AC closeup](crops/ac-units/11-east-transit-depot-ac.png) | [AC + porch](crops/ac-clearance/11-east-transit-depot-ac-porch-fit.png) |
| Lower East Residences | [AC closeup](crops/ac-units/12-lower-east-residences-ac.png) | [AC + porch](crops/ac-clearance/12-lower-east-residences-ac-porch-fit.png) |

## Shared downpipes

- [Three façade crops](crops/downpipe-contact-sheet.png)
- Individual images are in crops/downpipes/; 5×4 façades show both corner pipes and the narrower 3×4 façade shows the available outer corner.

## Review notes

- All 14 full-scene images and all 14 roof crops are included. The four AC-bearing buildings retain their required units.
- The AC fit test checks the unit bounds against the porch landing, treads, rail bodies and raised rail posts.
- The fill-style setter regression test covers every district building, copy-only twin façade and an alternate test theme.
- Earlier visual review evidence for roof equipment did not include the enlarged roof/AC crops explicitly requested; this set closes that evidence gap.
