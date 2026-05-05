var builder = WebApplication.CreateBuilder(args);

const string clientCorsPolicy = "ClientCorsPolicy";

builder.Services.AddCors(options =>
{
    options.AddPolicy(clientCorsPolicy, policy =>
    {
        policy
            .WithOrigins("http://localhost:5173", "https://localhost:5173")
            .AllowAnyHeader()
            .AllowAnyMethod();
    });
});

var app = builder.Build();

app.UseCors(clientCorsPolicy);

app.MapGet("/api/health", () => Results.Ok(new
{
    status = "ok",
    service = "DotNetReact.Api",
    timestamp = DateTimeOffset.UtcNow
}));

app.MapGet("/api/weather", () =>
{
    string[] summaries =
    [
        "Freezing",
        "Bracing",
        "Chilly",
        "Cool",
        "Mild",
        "Warm",
        "Balmy",
        "Hot"
    ];

    var forecast = Enumerable.Range(1, 5).Select(index =>
        new WeatherForecast(
            DateOnly.FromDateTime(DateTime.Now.AddDays(index)),
            Random.Shared.Next(-5, 36),
            summaries[Random.Shared.Next(summaries.Length)]
        ));

    return Results.Ok(forecast);
});

app.Run();

public sealed record WeatherForecast(DateOnly Date, int TemperatureC, string Summary)
{
    public int TemperatureF => 32 + (int)(TemperatureC / 0.5556);
}
