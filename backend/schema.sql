PRAGMA journal_mode=OFF;
PRAGMA synchronous=OFF;
PRAGMA temp_store=MEMORY;
PRAGMA cache_size=-256000;
CREATE TABLE matches(id INTEGER PRIMARY KEY,date TEXT,season TEXT,league TEXT,tournament TEXT,
 format TEXT,venue TEXT,team1 TEXT,team2 TEXT,result TEXT,gender TEXT,method TEXT);
CREATE TABLE players(id TEXT PRIMARY KEY,short TEXT,name TEXT,country TEXT,hand TEXT,style TEXT,role TEXT,photo TEXT);
CREATE TABLE innings(match INTEGER REFERENCES matches(id),inn INTEGER,team TEXT,target INTEGER,
 overs REAL,pre INTEGER,post INTEGER,PRIMARY KEY(match,inn)) WITHOUT ROWID;
CREATE TABLE balls(match INTEGER,inn INTEGER,seq INTEGER,over INTEGER,ball INTEGER,
 batter TEXT REFERENCES players(id),non_striker TEXT,bowler TEXT REFERENCES players(id),
 runs INTEGER,extras INTEGER,extra_type TEXT,conceded INTEGER,legal INTEGER,faced INTEGER,boundary INTEGER,
 kind TEXT,dismissed TEXT,out_id TEXT REFERENCES players(id),fielder TEXT,phase TEXT,required REAL,
 last_five INTEGER,after_wicket INTEGER,bx REAL,by REAL,sy REAL,sz REAL,speed REAL,delivery_type TEXT,
 PRIMARY KEY(match,inn,seq), FOREIGN KEY(match,inn) REFERENCES innings(match,inn)) WITHOUT ROWID;
CREATE TABLE tracking(match INTEGER,inn INTEGER,seq INTEGER,line TEXT,length TEXT,shot TEXT,
 control TEXT,angle REAL,distance REAL,zone INTEGER,direction TEXT,
 PRIMARY KEY(match,inn,seq), FOREIGN KEY(match,inn,seq) REFERENCES balls(match,inn,seq)) WITHOUT ROWID;
