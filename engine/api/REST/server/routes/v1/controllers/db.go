package controllers

import (
	"context"
	"database/sql"
	"net/http"
	"time"

	"github.com/gin-gonic/gin"
	db "github.com/officialhaze/gringottss/api-server/db/sqlc"
	"github.com/officialhaze/gringottss/api-server/helpers"
	"github.com/officialhaze/gringottss/api-server/logger"
	"github.com/officialhaze/gringottss/api-server/sqliteclient"
)

// Handle building the DB
func HandleBuildingDB(c *gin.Context) {
	_, err := helpers.BuildDB()
	if err != nil {
		c.IndentedJSON(http.StatusInternalServerError, map[string]string{
			"Error": err.Error(),
		})
		return
	}

	c.IndentedJSON(http.StatusOK, map[string]string{
		"message": "Success!",
	})
}

// Handle migrating old DB tables to current DB
func HandleOldDBMigration(c *gin.Context) {
	dbname := c.Param("dbname")

	if err := helpers.MigrateOldDB(dbname); err != nil {
		logger.ERROR().Println(err.Error())
		c.IndentedJSON(http.StatusInternalServerError, map[string]string{
			"Error": err.Error(),
		})
		return
	}

	c.IndentedJSON(http.StatusOK, map[string]string{
		"message": "Success!",
	})
}

// Handle backfilling existing rows in Url and Credential tables with hostname and domain
func HandleHostnameDomainBackfill(c *gin.Context) {
	// 1. Backfill URLs table.
	logger.INFO().Println("Back filling URLs table with Hostname and Domain...")

	urlsfetchctx, urlsfetchctxcancel := context.WithTimeout(c, 10*time.Second)
	defer urlsfetchctxcancel()

	if rows, err := sqliteclient.Queries.ListURLsWOHostnameDomain(urlsfetchctx); err == nil {
		for _, row := range rows {
			url := row.Url
			id := row.ID

			url = helpers.NormalizeURL(url)          // Normalize the URL
			hostname := helpers.GetHostnameFrom(url) // Get hostname from URL
			domain := helpers.GetDomainFrom(url)     // Get domain from URL

			// Update the row (backfill)
			updatectx, updatectxcancel := context.WithTimeout(c, 10*time.Second)
			if err := sqliteclient.Queries.UpdateURLWithHostnameDomainById(updatectx, db.UpdateURLWithHostnameDomainByIdParams{
				Hostname: sql.NullString{
					String: hostname,
					Valid:  true,
				},
				Domain: sql.NullString{
					String: domain,
					Valid:  true,
				},
				ID: id,
			}); err != nil {
				logger.ERROR().Printf("Failed to backfill: %s\n%s", url, err.Error())
			}
			updatectxcancel()
		}
	} else {
		logger.ERROR().Printf("Failed to backfill hostname & domain in URLs table!\n%s", err.Error())
	}

	// 2. Backfill Credentials table.
	logger.INFO().Println("Back filling Credentials table with Hostname and Domain...")

	credentialsfetchctx, credentialsfetchctxcancel := context.WithTimeout(c, 10*time.Second)
	defer credentialsfetchctxcancel()

	if rows, err := sqliteclient.Queries.ListCredentialsWOHostnameDomain(credentialsfetchctx); err == nil {
		for _, row := range rows {
			url := row.Url
			id := row.ID

			url = helpers.NormalizeURL(url)          // Normalize the URL
			hostname := helpers.GetHostnameFrom(url) // Get hostname from URL
			domain := helpers.GetDomainFrom(url)     // Get domain from URL

			// Update the row (backfill)
			updatectx, updatectxcancel := context.WithTimeout(c, 10*time.Second)
			if err := sqliteclient.Queries.UpdateCredentialWithHostnameDomainById(updatectx, db.UpdateCredentialWithHostnameDomainByIdParams{
				Hostname: sql.NullString{
					String: hostname,
					Valid:  true,
				},
				Domain: sql.NullString{
					String: domain,
					Valid:  true,
				},
				ID: id,
			}); err != nil {
				logger.ERROR().Printf("Failed to backfill: %s\n%s", url, err.Error())
			}
			updatectxcancel()
		}
	} else {
		logger.ERROR().Printf("Failed to backfill hostname & domain in Credentials table!\n%s", err.Error())
	}

	c.IndentedJSON(http.StatusOK, map[string]string{
		"message": "Operation completed.",
	})
}
