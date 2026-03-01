import {defineConfig} from 'drizzle-kit'

console.log(process.env.DATABASE_URL)

export default defineConfig({
    out:'./src/db/migration',
    dbCredentials:{
        url:process.env.DATABASE_URL!,
    },
    schema:'./src/db/schemas/*.ts',
    dialect:'postgresql'
})


// docker run -it --rm  --name my-mysql  -e MYSQL_ROOT_PASSWORD=Aslam106 -e MYSQL_DATABASE=compass-app -e MYSQL_USER=mdaslam -e MYSQL_PASSWORD=Aslam106 -p 3306:3306 mysql:latest