using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Vitrine.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AddEventShowOnHome : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<bool>(
                name: "ShowOnHome",
                table: "Events",
                type: "INTEGER",
                nullable: false,
                defaultValue: false);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "ShowOnHome",
                table: "Events");
        }
    }
}
