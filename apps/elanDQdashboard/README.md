# ELAN data quality dashboard

The dashboard is a MOLGENIS app at `/apps/elanDQdashboard/`. It shares the
MOLGENIS session and reads collection names from the configured catalogue schema.
The catalogue menu passes its schema to the dashboard. The central menu defaults
to `catalogue-demo`; use `?schema=<schema-name>` for another schema.

All status categories, quality percentages, refresh dates, pipeline notices,
roadmap details, and community examples are **simulated**. They do not describe
the actual collections. The community form is a mock-up: nothing is submitted,
uploaded, saved, or sent to a data manager. Do not enter sensitive data or
restricted files. Reproduction plans download locally and are not saved to
MOLGENIS.

## Build and run

The dashboard is packaged into the MOLGENIS backend with the other static apps:

```sh
./gradlew run
```

Open `http://localhost:8080/apps/elanDQdashboard/`. The catalogue is a separate
SSR application; start it separately for its navigation and collection links.
See `apps/catalogue/README.md`.
