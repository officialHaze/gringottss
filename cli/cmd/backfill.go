/*
Copyleft © 2026 Gringottss CLI <moinak.dey8@gmail.com>
*/
package cmd

import (
	"context"

	"github.com/officialHaze/gringottss/cli/helpers"
	"github.com/spf13/cobra"
)

var backfillHostnameDomain bool

type backfillTask struct {
	flagActive *bool
	runTask    func(ctx context.Context)
}

// encryptionkeygenCmd represents the encryptionkeygen command
var backfillCmd = &cobra.Command{
	Use:   "backfill",
	Short: "Backfill columns in DB. The backfilling is handled automatically by the engine.",
	// 	Long: `A longer description that spans multiple lines and likely contains examples
	// and usage of using your command. For example:

	// Cobra is a CLI library for Go that empowers applications.
	// This application is a tool to generate the needed files
	// to quickly create a Cobra application.`,
	Run: func(cmd *cobra.Command, args []string) {
		backfillTasks := map[string]backfillTask{
			"hostname-domain": {flagActive: &backfillHostnameDomain, runTask: helpers.BackfillHostnameDomain},
		}

		for _, task := range backfillTasks {
			if *task.flagActive {
				task.runTask(cmd.Context()) // NOTE: Task invloves calling the engine API to perform backfill opertations
			}
		}
	},
}

func init() {
	rootCmd.AddCommand(backfillCmd)

	// Here you will define your flags and configuration settings.

	// Cobra supports local flags which will only run when this command
	// is called directly
	backfillCmd.Flags().BoolVar(&backfillHostnameDomain, "hostname-domain", true, "Backfill hostname and domain columns in DB.")

	// Mark required flags here
}
