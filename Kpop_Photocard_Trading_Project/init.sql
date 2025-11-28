-- DROP tables
drop table AskFor;
drop table OfferToTradeOn;
drop table CreatesPostAndListsIn;
drop table Exchanges;
drop table ParticipateInTrade;
drop table HasCollection;
drop table HasWishList;
drop table Features;
drop table MemberBelongsTo;
drop table Photocard;
drop table AlbumInfo;
drop table OwnsChannel;
drop table MaleGroup;
drop table MixGroup;
drop table FemaleGroup;
drop table KpopGroup;
drop table debutInfo;
drop table AppUser;
drop table Market;

-- CREATE TABLES

create table Market (
    region varchar(50) primary key
);

create table AppUser (
    userID int primary key,
    username varchar(50) not null,
    email varchar(100) not null unique,
    address varchar(150)
);

CREATE TABLE DebutInfo (
    debutDate date primary key,
    generation int 
);

create table KpopGroup (
    groupName  varchar(50) primary key,
    debutDate  date,
    generation int,
    company    varchar(30),
    foreign key (debutDate) references DebutInfo(debutDate)
);

create table FemaleGroup (
    groupName varchar(50) primary key,
    foreign key (groupName) references KpopGroup(groupName)
        on delete cascade
);
-- ON DELETE CASCADE: if supertype row is removed, the subtype row must go to keep ISA consistent

create table MixGroup (
    groupName varchar(50) primary key,
    foreign key (groupName) references KpopGroup(groupName)
        on delete cascade
);
-- ON DELETE CASCADE: if supertype row is removed, the subtype row must go to keep ISA consistent

create table MaleGroup (
    groupName varchar(50) primary key,
    foreign key (groupName) references KpopGroup(groupName)
        on delete cascade
);
-- ON DELETE CASCADE: if supertype row is removed, the subtype row must go to keep ISA consistent

create table OwnsChannel (
    region    varchar(50) not null,
    channelID int not null,
    groupName varchar(50) not null,
    primary key (region, channelID),
    foreign key (region) references Market(region)
        on delete cascade,
    foreign key (groupName) references KpopGroup(groupName)
        on delete cascade
);
-- ON DELETE CASCADE: Channel is a weak entity of market, so if market is deleted the channels under it should be deleted as well.
-- ON DELETE CASCADE: A group channel belongs to a group; if the group disappears, the channel has no meaning 

create table AlbumInfo (
    album varchar(100) primary key,
    company varchar(50)
);

create table Photocard (
    cardID int primary key,
    releaseDate date,
    album varchar(100),
    foreign key (album) references AlbumInfo(album)
        on delete set null
);
-- ON DELETE set null: Cards still exist historically without the album information

create table MemberBelongsTo (
    memberID   int primary key,
    memberName varchar(50),
    birthdate  date,
    groupName  varchar(50) not null,
    foreign key (groupName) references KpopGroup(groupName)
        on delete cascade
);
-- ON DELETE CASCADE: If a group is deleted, the members it has is deleted as well

create table Features (
    cardID int not null,
    memberID int not null,
    primary key (cardID, memberID),
    foreign key (cardID) references Photocard(cardID)
        on delete cascade,
    foreign key (memberID) references MemberBelongsTo(memberID)
        on delete cascade
);
-- ON DELETE CASCADE: if a card is deleted then there is no such a "features in" relationship
-- ON DELETE CASCADE: if a member is deleted, the corresponding feature relations are also removed.

create table HasWishList (
    userID int not null,
    cardID int not null,
    preferenceRanking int,
    primary key (userID, cardID),
    foreign key (userID) references AppUser(userID)
        on delete cascade,
    foreign key (cardID) references Photocard(cardID)
        on delete cascade
);
-- ON DELETE CASCADE: A wishlist entry depend on an user and a card; delete them when parent disappears.

create table HasCollection (
    userID int not null,
    cardID int not null,
    primary key (userID, cardID),
    foreign key (userID) references AppUser(userID)
        on delete cascade,
    foreign key (cardID) references Photocard(cardID)
        on delete cascade
);
-- ON DELETE CASCADE: A collection is owned by a user and references a card; cascade on parent deletes.

create table ParticipateInTrade (
    tradeID int primary key,
    status varchar(20),
    userID1 int not null,
    userID2 int not null,
    foreign key (userID1) references AppUser(userID)
        on delete cascade,
    foreign key (userID2) references AppUser(userID)
        on delete cascade
);
-- ON DELETE CASCADE: a trade without even one of its participant is invalid

create table Exchanges (
    cardID int not null,
    tradeID int not null,
    primary key (cardID, tradeID),
    foreign key (cardID) references Photocard(cardID)
        on delete cascade,
    foreign key (tradeID) references ParticipateInTrade(tradeID)
        on delete cascade
);
-- ON DELETE CASCADE: exchange rows map cards to trades; cascade when either side is removed.

create table CreatesPostAndListsIn (
    postID int primary key,
    status varchar(20),
    dateTime timestamp,
    userID int not null,
    region varchar(50),
    foreign key (userID) references AppUser(userID)
        on delete cascade,
    foreign key (region) references Market(region)
        on delete cascade
);
-- ON DELETE CASCADE: posts belong to users; cascade on user delete
-- ON DELETE CASCADE: posts are posted on a certain market, if the market is gone then the post is gone

create table OfferToTradeOn (
    postID int not null,
    cardID int not null,
    primary key (postID, cardID),
    foreign key (postID) references CreatesPostAndListsIn(postID)
        on delete cascade,
    foreign key (cardID) references Photocard(cardID)
        on delete cascade
);
-- ON DELETE CASCADE: without the post and the card there is no one who offers the trade and nothing to trade on, so cascade

create table AskFor (
    postID int not null,
    cardID int not null,
    primary key (postID, cardID),
    foreign key (postID) references CreatesPostAndListsIn(postID)
        on delete cascade,
    foreign key (cardID) references Photocard(cardID)
        on delete cascade
);
-- ON DELETE CASCADE: without the post and the card there is no one who asks for a card and nothing to trade on, so cascade

-- INSERT tables
-- (8) INSERT STATEMENTS

insert into Market(region) values ('Canada');
insert into Market(region) values ('USA');
insert into Market(region) values ('China');
insert into Market(region) values ('Korea');
insert into Market(region) values ('Japan');

insert into AppUser(userID, username, email, address) values (1, 'joanna', 'joanna@example.com', 'Vancouver, BC, Canada');
insert into AppUser(userID, username, email, address) values (2, 'june', 'june@example.com', 'Burnaby, BC, Canada');
insert into AppUser(userID, username, email, address) values (3, 'jay', 'jay@example.com', 'Seattle, WA, USA');
insert into AppUser(userID, username, email, address) values (4, 'yuki', 'yuki@example.com', 'Osaka, Japan');
insert into AppUser(userID, username, email, address) values (5, 'han', 'han@example.com', 'Seoul, Korea');

INSERT INTO DebutInfo (debutDate, generation) VALUES (date '1996-09-07', 1);
INSERT INTO DebutInfo (debutDate, generation) VALUES (date '2004-02-06', 2);
INSERT INTO DebutInfo (debutDate, generation) VALUES (date '2015-10-20', 3);
INSERT INTO DebutInfo (debutDate, generation) VALUES (date '2013-06-12', 3);
INSERT INTO DebutInfo (debutDate, generation) VALUES (date '2020-11-17', 4);
INSERT INTO DebutInfo (debutDate, generation) VALUES (date '2016-08-08', 3);  
INSERT INTO DebutInfo (debutDate, generation) VALUES (date '2014-08-01', 3);  
INSERT INTO DebutInfo (debutDate, generation) VALUES (date '2021-12-01', 4);  
INSERT INTO DebutInfo (debutDate, generation) VALUES (date '2022-08-01', 4);  
INSERT INTO DebutInfo (debutDate, generation) VALUES (date '2017-07-19', 3);  
INSERT INTO DebutInfo (debutDate, generation) VALUES (date '2020-09-21', 4);  
INSERT INTO DebutInfo (debutDate, generation) VALUES (date '2010-09-30', 2);  
INSERT INTO DebutInfo (debutDate, generation) VALUES (date '2022-10-28', 4);  
INSERT INTO DebutInfo (debutDate, generation) VALUES (date '2014-04-07', 3);  
INSERT INTO DebutInfo (debutDate, generation) VALUES (date '2013-06-13', 3);  
INSERT INTO DebutInfo (debutDate, generation) VALUES (date '2012-04-08', 2);  
INSERT INTO DebutInfo (debutDate, generation) VALUES (date '2015-05-26', 3);  
INSERT INTO DebutInfo (debutDate, generation) VALUES (date '2018-03-25', 4);  
INSERT INTO DebutInfo (debutDate, generation) VALUES (date '2016-04-09', 3);  

insert into KpopGroup(groupName, debutDate, generation, company) values ('TWICE', date '2015-10-20', 3, 'JYP Entertainment');
insert into KpopGroup(groupName, debutDate, generation, company) values ('BLACKPINK', date '2016-08-08', 3, 'YG Entertainment');
insert into KpopGroup(groupName, debutDate, generation, company) values ('Red Velvet', date '2014-08-01', 3, 'SM Entertainment');
insert into KpopGroup(groupName, debutDate, generation, company) values ('IVE',       date '2021-12-01', 4, 'Starship Entertainment');
insert into KpopGroup(groupName, debutDate, generation, company) values ('NewJeans',  date '2022-08-01', 4, 'ADOR');
insert into KpopGroup(groupName, debutDate, generation, company) values ('KARD', date '2017-07-19', 3, 'DSP Media');
insert into KpopGroup(groupName, debutDate, generation, company) values ('Checkmate', date '2020-09-21', 4, 'Grace Company');
insert into KpopGroup(groupName, debutDate, generation, company) values ('Co-Ed School', date '2010-09-30', 2, 'Core Contents Media');
insert into KpopGroup(groupName, debutDate, generation, company) values ('TripleS',   date '2022-10-28', 4, 'MODHAUS');
insert into KpopGroup(groupName, debutDate, generation, company) values ('AKMU',      date '2014-04-07', 3, 'YG Entertainment');
insert into KpopGroup(groupName, debutDate, generation, company) values ('BTS', date '2013-06-13', 3, 'HYBE');
insert into KpopGroup(groupName, debutDate, generation, company) values ('EXO', date '2012-04-08', 2, 'SM Entertainment');
insert into KpopGroup(groupName, debutDate, generation, company) values ('SEVENTEEN', date '2015-05-26', 3, 'Pledis Entertainment');
insert into KpopGroup(groupName, debutDate, generation, company) values ('Stray Kids',date '2018-03-25', 4, 'JYP Entertainment');
insert into KpopGroup(groupName, debutDate, generation, company) values ('NCT',       date '2016-04-09', 3, 'SM Entertainment');

insert into FemaleGroup(groupName) values ('TWICE');
insert into FemaleGroup(groupName) values ('BLACKPINK');
insert into FemaleGroup(groupName) values ('Red Velvet');
insert into FemaleGroup(groupName) values ('IVE');
insert into FemaleGroup(groupName) values ('NewJeans');

insert into MixGroup(groupName) values ('KARD');
insert into MixGroup(groupName) values ('Checkmate');
insert into MixGroup(groupName) values ('Co-Ed School');
insert into MixGroup(groupName) values ('TripleS');
insert into MixGroup(groupName) values ('AKMU');

insert into MaleGroup(groupName) values ('BTS');
insert into MaleGroup(groupName) values ('EXO');
insert into MaleGroup(groupName) values ('SEVENTEEN');
insert into MaleGroup(groupName) values ('Stray Kids');
insert into MaleGroup(groupName) values ('NCT');

insert into OwnsChannel(region, channelID, groupName) values ('Canada', 1, 'TWICE');
insert into OwnsChannel(region, channelID, groupName) values ('Canada', 2, 'BTS');
insert into OwnsChannel(region, channelID, groupName) values ('USA', 1, 'BLACKPINK');
insert into OwnsChannel(region, channelID, groupName) values ('Korea', 1, 'EXO');
insert into OwnsChannel(region, channelID, groupName) values ('Japan', 1, 'KARD');

insert into AlbumInfo(album, company) values ('Signal', 'JYP Entertainment');
insert into AlbumInfo(album, company) values ('The Album', 'YG Entertainment');
insert into AlbumInfo(album, company) values ('Perfect Velvet', 'SM Entertainment');
insert into AlbumInfo(album, company) values ('You Never Walk Alone', 'HYBE');
insert into AlbumInfo(album, company) values ('Love Shot', 'SM Entertainment');
insert into AlbumInfo(album, company) values ('More and More', 'JYP Entertainment');
insert into AlbumInfo(album, company) values ('Kill This Love', 'YG Entertainment');
insert into AlbumInfo(album, company) values ('Feel Special', 'JYP Entertainment');
insert into AlbumInfo(album, company) values ('Map of the Soul: 7', 'HYBE');
insert into AlbumInfo(album, company) values ('WINGS', 'HYBE');
insert into AlbumInfo(album, company) values ('Why So Lonely', 'JYP Entertainment');
insert into AlbumInfo(album, company) values ('Fancy You', 'JYP Entertainment');
insert into AlbumInfo(album, company) values ('Sticker', 'SM Entertainment');
insert into AlbumInfo(album, company) values ('Eyes Wide Open', 'JYP Entertainment');
insert into AlbumInfo(album, company) values ('Eyes on You', 'JYP Entertainment');

insert into Photocard(cardID, releaseDate, album) values (1001, date '2017-05-15', 'Signal');
insert into Photocard(cardID, releaseDate, album) values (1002, date '2020-10-02', 'The Album');
insert into Photocard(cardID, releaseDate, album) values (1003, date '2017-11-17', 'Perfect Velvet');
insert into Photocard(cardID, releaseDate, album) values (1004, date '2017-02-13', 'You Never Walk Alone');
insert into Photocard(cardID, releaseDate, album) values (1005, date '2018-12-13', 'Love Shot');
insert into Photocard(cardID, releaseDate, album) values (1006, date '2020-06-01', 'More and More');
insert into Photocard(cardID, releaseDate, album) values (1007, date '2019-04-22', 'Kill This Love');
insert into Photocard(cardID, releaseDate, album) values (1008, date '2019-07-29', 'Feel Special');
insert into Photocard(cardID, releaseDate, album) values (1009, date '2020-02-21', 'Map of the Soul: 7');
insert into Photocard(cardID, releaseDate, album) values (1010, date '2016-08-19', 'WINGS');
insert into Photocard(cardID, releaseDate, album) values (1011, date '2016-06-10', 'Why So Lonely');
insert into Photocard(cardID, releaseDate, album) values (1012, date '2019-05-15', 'Fancy You');
insert into Photocard(cardID, releaseDate, album) values (1013, date '2021-08-23', 'Sticker');
insert into Photocard(cardID, releaseDate, album) values (1014, date '2020-10-26', 'Eyes Wide Open');
insert into Photocard(cardID, releaseDate, album) values (1015, date '2018-03-26', 'Eyes on You');

insert into MemberBelongsTo(memberID, memberName, birthdate, groupName) values (201, 'Nayeon', date '1995-09-22', 'TWICE');
insert into MemberBelongsTo(memberID, memberName, birthdate, groupName) values (202, 'Jisoo', date '1995-01-03', 'BLACKPINK');
insert into MemberBelongsTo(memberID, memberName, birthdate, groupName) values (203, 'Irene', date '1991-03-29', 'Red Velvet');
insert into MemberBelongsTo(memberID, memberName, birthdate, groupName) values (204, 'BM', date '1992-10-20', 'KARD');
insert into MemberBelongsTo(memberID, memberName, birthdate, groupName) values (205, 'Jungkook', date '1997-09-01', 'BTS');

insert into Features(cardID, memberID) values (1001, 201);
insert into Features(cardID, memberID) values (1002, 202);
insert into Features(cardID, memberID) values (1003, 203);
insert into Features(cardID, memberID) values (1004, 205);
insert into Features(cardID, memberID) values (1005, 204);
insert into Features(cardID, memberID) values (1006, 201); 
insert into Features(cardID, memberID) values (1007, 201); 

insert into HasWishList(userID, cardID, preferenceRanking) values (1, 1002, 1);
insert into HasWishList(userID, cardID, preferenceRanking) values (1, 1004, 2);
insert into HasWishList(userID, cardID, preferenceRanking) values (2, 1001, 1);
insert into HasWishList(userID, cardID, preferenceRanking) values (3, 1005, 1);
insert into HasWishList(userID, cardID, preferenceRanking) values (5, 1003, 1);

insert into HasCollection(userID, cardID) values (1, 1001);
insert into HasCollection(userID, cardID) values (2, 1003);
insert into HasCollection(userID, cardID) values (3, 1002);
insert into HasCollection(userID, cardID) values (4, 1004);
insert into HasCollection(userID, cardID) values (5, 1005);
insert into HasCollection(userID, cardID) values (1, 1006);
insert into HasCollection(userID, cardID) values (1, 1007);
insert into HasCollection(userID, cardID) values (2, 1001);
insert into HasCollection(userID, cardID) values (2, 1006);
insert into HasCollection(userID, cardID) values (2, 1007);
insert into HasCollection(userID, cardID) values (3, 1006); 
insert into HasCollection(userID, cardID) values (5, 1007);

insert into ParticipateInTrade(tradeID, status, userID1, userID2) values (9001, 'pending', 1, 2);
insert into ParticipateInTrade(tradeID, status, userID1, userID2) values (9002, 'completed', 2, 3);
insert into ParticipateInTrade(tradeID, status, userID1, userID2) values (9003, 'pending', 3, 4);
insert into ParticipateInTrade(tradeID, status, userID1, userID2) values (9004, 'cancelled', 4, 5);
insert into ParticipateInTrade(tradeID, status, userID1, userID2) values (9005, 'completed', 1, 5);
insert into ParticipateInTrade(tradeID, status, userID1, userID2) values (9006, 'pending',   3, 1);
insert into ParticipateInTrade(tradeID, status, userID1, userID2) values (9007, 'pending',   2, 3);
insert into ParticipateInTrade(tradeID, status, userID1, userID2) values (9008, 'completed', 4, 1);
insert into ParticipateInTrade(tradeID, status, userID1, userID2) values (9009, 'pending',   5, 1);
insert into ParticipateInTrade(tradeID, status, userID1, userID2) values (9010, 'cancelled', 2, 5);

insert into Exchanges(cardID, tradeID) values (1001, 9001);
insert into Exchanges(cardID, tradeID) values (1003, 9001);
insert into Exchanges(cardID, tradeID) values (1002, 9002);
insert into Exchanges(cardID, tradeID) values (1005, 9002);
insert into Exchanges(cardID, tradeID) values (1004, 9005);

INSERT INTO CreatesPostAndListsIn(postID, status, dateTime, userID, region) 
VALUES (3001, 'open',   TO_TIMESTAMP('2025-10-01 10:00:00', 'YYYY-MM-DD HH24:MI:SS'), 1, 'Canada');
INSERT INTO CreatesPostAndListsIn(postID, status, dateTime, userID, region) 
VALUES (3006, 'open',   TO_TIMESTAMP('2025-10-02 09:00:00', 'YYYY-MM-DD HH24:MI:SS'), 1, 'Canada');
INSERT INTO CreatesPostAndListsIn(postID, status, dateTime, userID, region) 
VALUES (3007, 'closed', TO_TIMESTAMP('2025-10-03 15:30:00', 'YYYY-MM-DD HH24:MI:SS'), 1, 'Canada');
INSERT INTO CreatesPostAndListsIn(postID, status, dateTime, userID, region) 
VALUES (3008, 'open',   TO_TIMESTAMP('2025-10-04 20:10:00', 'YYYY-MM-DD HH24:MI:SS'), 1, 'Canada');
INSERT INTO CreatesPostAndListsIn(postID, status, dateTime, userID, region) 
VALUES (3002, 'open',   TO_TIMESTAMP('2025-10-02 11:30:00', 'YYYY-MM-DD HH24:MI:SS'), 2, 'USA');
INSERT INTO CreatesPostAndListsIn(postID, status, dateTime, userID, region) 
VALUES (3009, 'closed', TO_TIMESTAMP('2025-10-05 18:45:00', 'YYYY-MM-DD HH24:MI:SS'), 2, 'USA');
INSERT INTO CreatesPostAndListsIn(postID, status, dateTime, userID, region) 
VALUES (3003, 'closed', TO_TIMESTAMP('2025-10-03 09:15:00', 'YYYY-MM-DD HH24:MI:SS'), 3, 'Korea');
INSERT INTO CreatesPostAndListsIn(postID, status, dateTime, userID, region) 
VALUES (3004, 'open',   TO_TIMESTAMP('2025-10-04 21:45:00', 'YYYY-MM-DD HH24:MI:SS'), 4, 'Japan');
INSERT INTO CreatesPostAndListsIn(postID, status, dateTime, userID, region) 
VALUES (3005, 'open',   TO_TIMESTAMP('2025-10-05 14:20:00', 'YYYY-MM-DD HH24:MI:SS'), 5, 'China');

insert into OfferToTradeOn(postID, cardID) values (3001, 1001);
insert into OfferToTradeOn(postID, cardID) values (3002, 1003);
insert into OfferToTradeOn(postID, cardID) values (3003, 1002);
insert into OfferToTradeOn(postID, cardID) values (3004, 1004);
insert into OfferToTradeOn(postID, cardID) values (3005, 1005);
INSERT INTO OfferToTradeOn(postID, cardID) VALUES (3006, 1002);
INSERT INTO OfferToTradeOn(postID, cardID) VALUES (3007, 1004);
INSERT INTO OfferToTradeOn(postID, cardID) VALUES (3008, 1005);
INSERT INTO OfferToTradeOn(postID, cardID) VALUES (3009, 1001);

insert into AskFor(postID, cardID) values (3001, 1002);
insert into AskFor(postID, cardID) values (3002, 1001);
insert into AskFor(postID, cardID) values (3003, 1005);
insert into AskFor(postID, cardID) values (3004, 1003);
insert into AskFor(postID, cardID) values (3005, 1004);
INSERT INTO AskFor(postID, cardID) VALUES (3006, 1003);
INSERT INTO AskFor(postID, cardID) VALUES (3007, 1001);
INSERT INTO AskFor(postID, cardID) VALUES (3008, 1002);
INSERT INTO AskFor(postID, cardID) VALUES (3009, 1005);

commit;