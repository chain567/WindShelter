import type { Scenario } from './types'

// Schematic coordinates from the original demo. All times and wind values are simulated.
export const demoScenario: Scenario = {
  "label": "Simulated demo",
  "source": "demo",
  "routes": [
    {
      "id": "A",
      "label": "Route A",
      "segments": [
        {
          "id": "A1",
          "label": "Segment A1",
          "path": [
            [
              40.6928,
              -73.9877
            ],
            [
              40.6932,
              -73.9877
            ]
          ],
          "walkSeconds": 100,
          "meanWindMps": 4
        },
        {
          "id": "A2",
          "label": "Segment A2",
          "path": [
            [
              40.6932,
              -73.9877
            ],
            [
              40.6936,
              -73.987
            ],
            [
              40.6936,
              -73.9859
            ]
          ],
          "walkSeconds": 120,
          "meanWindMps": 4
        }
      ]
    },
    {
      "id": "B",
      "label": "Route B",
      "segments": [
        {
          "id": "B1",
          "label": "Segment B1",
          "path": [
            [
              40.6928,
              -73.9877
            ],
            [
              40.6925,
              -73.9871
            ]
          ],
          "walkSeconds": 110,
          "meanWindMps": 2
        },
        {
          "id": "B2",
          "label": "Segment B2",
          "path": [
            [
              40.6925,
              -73.9871
            ],
            [
              40.6928,
              -73.986
            ]
          ],
          "walkSeconds": 30,
          "meanWindMps": 8
        },
        {
          "id": "B3",
          "label": "Segment B3",
          "path": [
            [
              40.6928,
              -73.986
            ],
            [
              40.6936,
              -73.9859
            ]
          ],
          "walkSeconds": 122,
          "meanWindMps": 2
        }
      ]
    }
  ]
}

export const fieldScenario: Scenario = { label: 'Field measurements', source: 'field', routes: [] }
