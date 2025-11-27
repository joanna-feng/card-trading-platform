--Query 2 — UPDATE: Updates multiple non-key attributes in AppUser, including a UNIQUE attribute (email).
UPDATE AppUser
SET username = :username,
    email    = :email,
    address  = :address
WHERE userID = :userID;

--Query 4 — SELECTION: Multi-attribute filtering on CreatesPostAndListsIn using arbitrary AND/OR conditions

SELECT
                p.postID,
                p.status,
                TRUNC(p.dateTime) AS postDate, 
                p.userID,
                p.region,
                ot.cardID AS offerCardID,
                af.cardID AS askForCardID
            FROM CreatesPostAndListsIn p
                 JOIN OfferToTradeOn ot ON p.postID = ot.postID
                 JOIN AskFor        af ON p.postID = af.postID
            WHERE (:region IS NULL OR UPPER(p.region) = UPPER(:region))
              AND (:status IS NULL OR UPPER(p.status) = UPPER(:status))
              AND (:userID IS NULL OR p.userID = :userID)
              AND (:fromDate IS NULL
                   OR TRUNC(p.dateTime) >= TO_DATE(:fromDate, 'YYYY-MM-DD'))
              AND (:toDate   IS NULL
                   OR TRUNC(p.dateTime) <= TO_DATE(:toDate,   'YYYY-MM-DD'))
            ORDER BY postDate DESC, p.postID;

--Query 9 — Nested Aggregation with GROUP BY. 
--finds which regions are “more active than average”, based on how many posts each user make.
SELECT t.region,
       AVG(t.posts_per_user) AS avg_posts_per_user
FROM  (
          SELECT p.region,
                 p.userID,
                 COUNT(*) AS posts_per_user
          FROM   CreatesPostAndListsIn p
          GROUP BY p.region, p.userID
      ) t
GROUP BY t.region
HAVING AVG(t.posts_per_user) >
       (
           SELECT AVG(inner_t.posts_per_user)
           FROM   (
                      SELECT p2.userID,
                             COUNT(*) AS posts_per_user
                      FROM   CreatesPostAndListsIn p2
                      GROUP BY p2.userID
                  ) inner_t
       )
ORDER BY avg_posts_per_user DESC;

--Query 10 — DIVISION:Finds users who own all photocards of a given group(Twice)
SELECT u.userID, u.username
FROM   AppUser u
MINUS
SELECT DISTINCT u2.userID, u2.username
FROM   AppUser u2
       CROSS JOIN (
            SELECT DISTINCT pc.cardID
            FROM   Photocard       pc
                   JOIN Features        f  ON f.cardID  = pc.cardID
                   JOIN MemberBelongsTo mb ON mb.memberID = f.memberID
            WHERE  mb.groupName = 'TWICE'
       ) requiredCards
       LEFT JOIN HasCollection hc
              ON hc.userID = u2.userID
             AND hc.cardID = requiredCards.cardID
WHERE  hc.cardID IS NULL;