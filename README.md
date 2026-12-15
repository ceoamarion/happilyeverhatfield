# Happily Ever Hatfield

Christian and Jadore’s wedding invitation, photo gallery and RSVP.

GitHub Pages publishes the docs folder from main. Run npm install with Node 24 and npm run build after changing src or public. Commit updated docs alongside the source.

The server folder contains the matching API, database migrations and integration checks for the separate Sites deployment. The API stores RSVPs and validates door access. Set DOOR_CODE as a server secret. Never add guest records or a code to this repository. Deploy server changes separately on Sites.
