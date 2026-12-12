const { seedHistory } = require("./lib/storage");
seedHistory().then(() => console.log("Seed record saved.")).catch(error => {
    console.error(error.message);
    process.exitCode = 1;
});
