import fs from "node:fs"
for(const route of ["rsvp","check-in"]) {
  fs.mkdirSync("docs/"+route,{recursive:true})
  fs.copyFileSync("docs/index.html","docs/"+route+"/index.html")
}
fs.writeFileSync("docs/.nojekyll","")
