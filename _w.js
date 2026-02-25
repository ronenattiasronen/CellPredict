const fs=require('fs');const p=process.argv[2];const c=fs.readFileSync(process.argv[3],'utf8');fs.writeFileSync(p,c);console.log('ok');
