-- CREATE TABLES
-- (7) SQL DDL
-- We know that there should be "ON UPDATE CASCADE", but Oracle won't support it.
-- So we will use delete&insert instead of update to accomodate that.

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

commit;